import crypto from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "mongodb://127.0.0.1:27017/pixelmart-test-mock";
process.env.BETTER_AUTH_SECRET = "better_auth_test_secret_32_characters_long";
process.env.DOWNLOAD_TOKEN_SECRET = "";
process.env.AI_API_KEY = "";
process.env.IMGBB_API_KEY = "test_imgbb_api_key";

let resolveUploadReference: typeof import("../../src/modules/uploads/upload.service.js").resolveUploadReference;
let uploadService: typeof import("../../src/modules/uploads/upload.service.js").uploadService;
let createProductSchema: typeof import("../../src/modules/products/product.validation.js").createProductSchema;
let listProductsQuerySchema: typeof import("../../src/modules/products/product.validation.js").listProductsQuerySchema;
let recommendationsQuerySchema: typeof import("../../src/modules/recommendations/recommendation.validation.js").recommendationsQuerySchema;
let updateOwnProfileSchema: typeof import("../../src/modules/users/user.validation.js").updateOwnProfileSchema;
let listUsersQuerySchema: typeof import("../../src/modules/users/user.validation.js").listUsersQuerySchema;
let recommendationService: typeof import("../../src/modules/recommendations/recommendation.service.js").recommendationService;

const makeUploadToken = (payload: Record<string, unknown>, secret = process.env.BETTER_AUTH_SECRET!) => {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `upload:${encoded}.${signature}`;
};

beforeAll(async () => {
  ({ resolveUploadReference, uploadService } = await import("../../src/modules/uploads/upload.service.js"));
  ({ createProductSchema, listProductsQuerySchema } = await import("../../src/modules/products/product.validation.js"));
  ({ recommendationsQuerySchema } = await import("../../src/modules/recommendations/recommendation.validation.js"));
  ({ updateOwnProfileSchema, listUsersQuerySchema } = await import("../../src/modules/users/user.validation.js"));
  ({ recommendationService } = await import("../../src/modules/recommendations/recommendation.service.js"));
});

describe("ImgBB public image uploads", () => {
  const mockImgBB = (data: Record<string, unknown>) =>
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, data }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

  it("returns the direct full-size image URL instead of the viewer or thumbnail URL", async () => {
    const fetchSpy = mockImgBB({
      url: "https://i.ibb.co/abc123/preview.png",
      display_url: "https://i.ibb.co/thumb/preview.png",
      url_viewer: "https://ibb.co/abc123",
    });
    try {
      const result = await uploadService.uploadImageToImgBB(Buffer.from("image-bytes"), "preview.png", "image/png");
      expect(result.url).toBe("https://i.ibb.co/abc123/preview.png");
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("rejects an HTML viewer page when no direct image URL is returned", async () => {
    const fetchSpy = mockImgBB({ url_viewer: "https://ibb.co/abc123" });
    try {
      await expect(
        uploadService.uploadImageToImgBB(Buffer.from("image-bytes"), "preview.png", "image/png")
      ).rejects.toThrow("ImgBB did not return a public image URL");
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

describe("product creation validation", () => {
  const sellerId = "65a1b2c3d4e5f60718293a4b";
  const longName = `${"a".repeat(100)}.zip`;
  const longUploadToken = makeUploadToken({
    sellerId,
    fileStorageKey: `products/${sellerId}/${crypto.randomUUID()}-${longName}`,
    fileName: longName,
    fileType: "application/zip",
    fileSize: 1024000,
    exp: Date.now() + 60 * 60 * 1000,
  });

  const validBody = (overrides: Record<string, unknown> = {}) => ({
    categoryId: "65a1b2c3d4e5f60718293a4c",
    name: "Nova SaaS Dashboard UI Kit",
    shortDescription: "A polished dashboard kit",
    description: "Includes Figma and React source files for your next project.",
    thumbnail: "https://i.ibb.co/example/preview.png",
    fileStorageKey: longUploadToken,
    fileType: "ZIP",
    fileSize: 1024000,
    price: 7900,
    ...overrides,
  });

  it("accepts a long signed upload reference produced by a real file upload", () => {
    expect(longUploadToken.length).toBeGreaterThan(500);
    const parsed = createProductSchema.parse({ body: validBody() });
    expect(parsed.body.fileStorageKey).toBe(longUploadToken);
    expect(parsed.body.previewImages).toEqual([]);
    expect(parsed.body.tags).toEqual([]);
  });

  it("accepts numeric strings from HTML form input", () => {
    const parsed = createProductSchema.parse({
      body: validBody({ price: "7900", discountPrice: "4900", fileSize: "1024000" }),
    });
    expect(parsed.body.price).toBe(7900);
    expect(parsed.body.discountPrice).toBe(4900);
    expect(parsed.body.fileSize).toBe(1024000);
  });

  it("reports field-level errors for missing file size and invalid discount prices", () => {
    const missingSize = createProductSchema.safeParse({ body: validBody({ fileSize: 0 }) });
    expect(missingSize.success).toBe(false);
    if (!missingSize.success) {
      expect(missingSize.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: ["body", "fileSize"] }),
        ])
      );
    }

    const badDiscount = createProductSchema.safeParse({ body: validBody({ discountPrice: 7900 }) });
    expect(badDiscount.success).toBe(false);
    if (!badDiscount.success) {
      expect(badDiscount.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: ["body", "discountPrice"] }),
        ])
      );
    }
  });
});

describe("product catalog filter validation", () => {
  it("accepts minRating and format query parameters", () => {
    const parsed = listProductsQuerySchema.parse({
      query: { minRating: "4.5", format: "Figma,React / Next", sort: "rating" },
    });
    expect(parsed.query.minRating).toBe(4.5);
    expect(parsed.query.format).toBe("Figma,React / Next");
  });

  it("rejects out-of-range ratings", () => {
    expect(() => listProductsQuerySchema.parse({ query: { minRating: "6" } })).toThrow();
  });
});

describe("upload reference tokens", () => {
  const sellerId = "seller_123";
  const validPayload = {
    sellerId,
    fileStorageKey: `products/${sellerId}/asset.zip`,
    fileName: "asset.zip",
    fileType: "application/zip",
    fileSize: 1024,
    exp: Date.now() + 60 * 60 * 1000,
  };

  it("passes through existing private storage keys", () => {
    expect(resolveUploadReference("products/legacy.zip", sellerId)).toEqual({
      fileStorageKey: "products/legacy.zip",
    });
  });

  it("resolves a valid signed upload token into the real storage key and metadata", () => {
    const token = makeUploadToken(validPayload);
    expect(resolveUploadReference(token, sellerId)).toEqual({
      fileStorageKey: validPayload.fileStorageKey,
      fileName: "asset.zip",
      fileType: "application/zip",
      fileSize: 1024,
    });
  });

  it("rejects tokens issued to a different seller", () => {
    const token = makeUploadToken(validPayload);
    expect(() => resolveUploadReference(token, "seller_other")).toThrow("Invalid or expired");
  });

  it("rejects expired and tampered tokens", () => {
    const expired = makeUploadToken({ ...validPayload, exp: Date.now() - 1000 });
    expect(() => resolveUploadReference(expired, sellerId)).toThrow("Invalid or expired");

    const token = makeUploadToken(validPayload);
    const [encoded, signature] = token.slice("upload:".length).split(".");
    const tampered = makeUploadToken({ ...validPayload, fileSize: 9999 });
    const [, tamperedSignature] = tampered.slice("upload:".length).split(".");
    expect(() => resolveUploadReference(`upload:${encoded}.${tamperedSignature}`, sellerId)).toThrow("Invalid or expired");
    expect(signature).not.toBe(tamperedSignature);
  });

  it("rejects tokens signed with an unknown secret", () => {
    const token = makeUploadToken(validPayload, "wrong_secret_32_characters_long_here");
    expect(() => resolveUploadReference(token, sellerId)).toThrow("Invalid or expired");
  });
});

describe("new module request validation", () => {
  it("validates recommendation query parameters", () => {
    expect(recommendationsQuerySchema.parse({ query: { limit: "4" } }).query.limit).toBe(4);
    expect(() =>
      recommendationsQuerySchema.parse({ query: { productId: "not-an-object-id" } })
    ).toThrow();
  });

  it("validates own profile updates and admin user queries", () => {
    expect(updateOwnProfileSchema.parse({ body: { bio: "Designer" } }).body.bio).toBe("Designer");
    expect(() => updateOwnProfileSchema.parse({ body: {} })).toThrow("At least one field");
    expect(listUsersQuerySchema.parse({ query: { role: "seller", limit: "10" } }).query.limit).toBe(10);
  });
});

describe("rule-based recommendation ranking", () => {
  const base = { _id: "p1", name: "A", categoryId: "cat1", tags: ["figma"], averageRating: 3, totalSales: 10 };
  const sameCategory = { _id: "p2", name: "B", categoryId: "cat1", tags: ["figma", "ui"], averageRating: 4, totalSales: 100 };
  const differentCategory = { _id: "p3", name: "C", categoryId: "cat2", tags: ["other"], averageRating: 5, totalSales: 500 };

  it("weights category, tag overlap, rating and sales", () => {
    const ordered = recommendationService.scoreByRules(
      [differentCategory, base, sameCategory],
      { categoryId: "cat1", tags: ["figma"] }
    );
    expect(ordered.map((item) => item._id)).toEqual(["p2", "p1", "p3"]);
  });

  it("falls back to recommended ranking without AI when AI_API_KEY is unset", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const findChain: any = {
      select: () => findChain,
      sort: () => findChain,
      limit: () => findChain,
      lean: async () => [base, sameCategory, differentCategory],
    };
    const Product = (await import("../../src/modules/products/product.model.js")).Product;
    vi.spyOn(Product, "find").mockReturnValue(findChain as any);

    const result = await recommendationService.getRecommendations({ limit: 2 });
    expect(result.source).toBe("rule_based");
    expect(result.items.map((item) => item._id)).toEqual(["p3", "p2"]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
