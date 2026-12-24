import mongoose from "mongoose";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "mongodb://127.0.0.1:27017/pixelmart-test-mock";
process.env.BETTER_AUTH_SECRET = "better_auth_test_secret_32_characters_long";
process.env.BETTER_AUTH_URL = "http://localhost:8080";
process.env.WEB_URL = "http://localhost:3000";
process.env.TRUSTED_ORIGINS = "http://localhost:3000";
process.env.STRIPE_SECRET_KEY = "sk_test_mock_key_not_real";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret";
process.env.AI_API_KEY = "";
process.env.IMGBB_API_KEY = "";
process.env.STORAGE_ENDPOINT = "";
process.env.STORAGE_REGION = "";
process.env.STORAGE_BUCKET = "";
process.env.STORAGE_ACCESS_KEY_ID = "";
process.env.STORAGE_SECRET_ACCESS_KEY = "";

type UserDoc = {
  id: string;
  _id: string;
  name: string;
  email: string;
  role: "buyer" | "seller" | "admin";
  isBlocked: boolean;
  bio?: string;
  createdAt: Date;
  updatedAt: Date;
};

const users: UserDoc[] = [];
const deletedSessions: string[] = [];

vi.mock("../../src/config/auth.js", () => ({
  getAuth: () => ({
    api: {
      getSession: async ({ headers }: { headers: Headers }) => {
        const key = headers.get("x-test-user");
        const user = users.find((entry) => entry.id === key);
        if (!user) return null;
        return {
          session: { id: `sess_${user.id}`, userId: user.id, expiresAt: new Date(Date.now() + 3600000), token: `tok_${user.id}` },
          user,
        };
      },
    },
  }),
}));

const matches = (doc: Record<string, any>, filter: Record<string, any>): boolean => {
  return Object.entries(filter).every(([key, cond]) => {
    if (key === "$or") return (cond as Record<string, any>[]).some((branch) => matches(doc, branch));
    if (key === "$and") return (cond as Record<string, any>[]).every((branch) => matches(doc, branch));
    const value = doc[key];
    if (cond && typeof cond === "object" && !(cond instanceof Date)) {
      if ("$ne" in cond) return value !== cond.$ne;
      if ("$regex" in cond) {
        return typeof value === "string" && new RegExp(cond.$regex, cond.$options ?? "").test(value);
      }
    }
    return String(value) === String(cond) || value === cond;
  });
};

const userCollection = {
  findOne: async (filter: Record<string, any>) => users.find((user) => matches(user, filter)) ?? null,
  findOneAndUpdate: async (filter: Record<string, any>, update: Record<string, any>) => {
    const user = users.find((entry) => matches(entry, filter));
    if (!user) return null;
    Object.assign(user, update.$set);
    return user;
  },
  updateOne: async (filter: Record<string, any>, update: Record<string, any>) => {
    const user = users.find((entry) => matches(entry, filter));
    if (!user) return { matchedCount: 0 };
    Object.assign(user, update.$set);
    return { matchedCount: 1 };
  },
  find: (filter: Record<string, any>) => {
    const items = users.filter((user) => matches(user, filter));
    return {
      sort: () => ({
        skip: (n: number) => ({
          limit: (m: number) => ({
            toArray: async () => items.slice(n, n + m),
          }),
        }),
      }),
    };
  },
  countDocuments: async (filter: Record<string, any>) => users.filter((user) => matches(user, filter)).length,
};

const catalogProducts = [
  {
    _id: "507f1f77bcf86cd799439011",
    name: "Design System Kit",
    shortDescription: "Figma components",
    categoryId: "cat_design",
    tags: ["figma", "ui"],
    averageRating: 4.8,
    totalSales: 90,
    status: "approved",
  },
  {
    _id: "507f1f77bcf86cd799439012",
    name: "Next.js Starter",
    shortDescription: "TypeScript starter",
    categoryId: "cat_code",
    tags: ["next.js", "typescript"],
    averageRating: 4.5,
    totalSales: 150,
    status: "approved",
  },
];

let app: typeof import("../../src/app.js").default;

beforeAll(async () => {
  Object.defineProperty(mongoose.connection, "db", {
    configurable: true,
    value: {
      collection: (name: string) =>
        name === "session"
          ? { deleteMany: async (filter: Record<string, any>) => { deletedSessions.push(String(filter.userId)); return { deletedCount: 1 }; } }
          : userCollection,
    },
  });

  app = (await import("../../src/app.js")).default;

  const Product = (await import("../../src/modules/products/product.model.js")).Product;
  const chain: any = {
    select: () => chain,
    sort: () => chain,
    limit: () => chain,
    lean: async () => catalogProducts,
  };
  vi.spyOn(Product, "find").mockReturnValue(chain as any);
  vi.spyOn(Product, "findOne").mockImplementation(((filter: Record<string, any>) => ({
    select: () => ({
      lean: async () =>
        filter?.slug === "design-system-kit"
          ? {
              _id: "507f1f77bcf86cd799439011",
              name: "Design System Kit",
              slug: "design-system-kit",
              sellerId: "507f191e810c19729de860eb",
              status: "approved",
              price: 2500,
            }
          : null,
    }),
  })) as any);
});

beforeEach(() => {
  users.length = 0;
  deletedSessions.length = 0;
  const now = new Date();
  users.push(
    { id: "507f191e810c19729de860ea", _id: "507f191e810c19729de860ea", name: "Admin", email: "admin@example.com", role: "admin", isBlocked: false, createdAt: now, updatedAt: now },
    { id: "507f191e810c19729de860eb", _id: "507f191e810c19729de860eb", name: "Seller", email: "seller@example.com", role: "seller", isBlocked: false, createdAt: now, updatedAt: now },
    { id: "507f191e810c19729de860ec", _id: "507f191e810c19729de860ec", name: "Buyer", email: "buyer@example.com", role: "buyer", isBlocked: false, createdAt: now, updatedAt: now }
  );
});

describe("user management endpoints", () => {
  it("returns the authenticated user's profile", async () => {
    const res = await request(app).get("/api/v1/users/me").set("x-test-user", "507f191e810c19729de860ec");
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: "507f191e810c19729de860ec", role: "buyer" });
    expect(res.body.data._id).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("updates own profile fields", async () => {
    const res = await request(app)
      .patch("/api/v1/users/me")
      .set("x-test-user", "507f191e810c19729de860ec")
      .send({ bio: "Digital collector" });
    expect(res.status).toBe(200);
    expect(res.body.data.bio).toBe("Digital collector");
  });

  it("requires admin role for listing users", async () => {
    expect((await request(app).get("/api/v1/users").set("x-test-user", "507f191e810c19729de860ec")).status).toBe(403);
    const res = await request(app).get("/api/v1/users?role=seller").set("x-test-user", "507f191e810c19729de860ea");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
  });

  it("blocks a buyer, deletes their sessions, and unblocks them", async () => {
    const blocked = await request(app)
      .patch("/api/v1/users/507f191e810c19729de860ec/block")
      .set("x-test-user", "507f191e810c19729de860ea");
    expect(blocked.status).toBe(200);
    expect(blocked.body.data.isBlocked).toBe(true);
    expect(deletedSessions).toContain("507f191e810c19729de860ec");
    const blockedMe = await request(app).get("/api/v1/users/me").set("x-test-user", "507f191e810c19729de860ec");
    expect(blockedMe.status).toBe(200);
    expect(blockedMe.body.data.isBlocked).toBe(true);
    expect((await request(app).get("/api/v1/users").set("x-test-user", "507f191e810c19729de860ec")).status).toBe(403);

    const unblocked = await request(app)
      .patch("/api/v1/users/507f191e810c19729de860ec/unblock")
      .set("x-test-user", "507f191e810c19729de860ea");
    expect(unblocked.status).toBe(200);
    expect(unblocked.body.data.isBlocked).toBe(false);
  });

  it("protects self-block and admin blocking", async () => {
    expect((await request(app).patch("/api/v1/users/admin_1/block").set("x-test-user", "507f191e810c19729de860ea")).status).toBe(400);
    expect((await request(app).patch("/api/v1/users/seller_1/block").set("x-test-user", "507f191e810c19729de860eb")).status).toBe(403);
  });
});

describe("recommendations endpoint", () => {
  it("returns rule-based recommendations from the approved catalog", async () => {
    const res = await request(app).get("/api/v1/recommendations?limit=2");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.source).toBe("rule_based");
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].name).toBe("Design System Kit");
  });

  it("validates product id before querying", async () => {
    expect((await request(app).get("/api/v1/products/invalid-id/recommendations")).status).toBe(400);
  });
});

describe("public product detail", () => {
  it("includes seller display info and never exposes private storage keys", async () => {
    const res = await request(app).get("/api/v1/products/slug/design-system-kit");
    expect(res.status).toBe(200);
    expect(res.body.data.seller).toMatchObject({ name: "Seller" });
    expect(res.body.data.fileStorageKey).toBeUndefined();
  });
});
