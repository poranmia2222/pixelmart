import mongoose from "mongoose";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "mongodb://127.0.0.1:27017/pixelmart-test-mock";
process.env.BETTER_AUTH_SECRET = "better_auth_test_secret_32_characters_long";
process.env.BETTER_AUTH_URL = "http://localhost:5000";
process.env.WEB_URL = "http://localhost:3000";
process.env.TRUSTED_ORIGINS = "http://localhost:3000";
process.env.STRIPE_SECRET_KEY = "sk_test_mock_key_not_real";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_pixelmart_phase7_secret";
process.env.STRIPE_SUCCESS_URL = "http://localhost:3000/checkout/success";
process.env.STRIPE_CANCEL_URL = "http://localhost:3000/checkout/cancel";
process.env.STRIPE_CURRENCY = "usd";
process.env.DOWNLOAD_TOKEN_SECRET = "download_test_secret_pixelmart_phase7_32chars";
process.env.STORAGE_ENDPOINT = "";
process.env.STORAGE_REGION = "";
process.env.STORAGE_BUCKET = "";
process.env.STORAGE_ACCESS_KEY_ID = "";
process.env.STORAGE_SECRET_ACCESS_KEY = "";

type TestUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: "buyer" | "seller" | "admin";
  isBlocked: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const TEST_USERS: Record<string, TestUser> = {
  buyer1: { id: "user_buyer_1", name: "Alice Buyer", email: "alice@example.com", emailVerified: true, role: "buyer", isBlocked: false, createdAt: new Date(), updatedAt: new Date() },
  buyer2: { id: "user_buyer_2", name: "Bob Buyer", email: "bob@example.com", emailVerified: true, role: "buyer", isBlocked: false, createdAt: new Date(), updatedAt: new Date() },
  buyer3: { id: "user_buyer_3", name: "Cara Buyer", email: "cara@example.com", emailVerified: true, role: "buyer", isBlocked: false, createdAt: new Date(), updatedAt: new Date() },
  buyer4: { id: "user_buyer_4", name: "Dan Buyer", email: "dan@example.com", emailVerified: true, role: "buyer", isBlocked: false, createdAt: new Date(), updatedAt: new Date() },
  buyer5: { id: "user_buyer_5", name: "Eve Buyer", email: "eve@example.com", emailVerified: true, role: "buyer", isBlocked: false, createdAt: new Date(), updatedAt: new Date() },
  blocked: { id: "user_blocked_1", name: "Blocked Buyer", email: "blocked@example.com", emailVerified: true, role: "buyer", isBlocked: true, createdAt: new Date(), updatedAt: new Date() },
  seller1: { id: "user_seller_1", name: "Seller One", email: "seller1@example.com", emailVerified: true, role: "seller", isBlocked: false, createdAt: new Date(), updatedAt: new Date() },
  seller2: { id: "user_seller_2", name: "Seller Two", email: "seller2@example.com", emailVerified: true, role: "seller", isBlocked: false, createdAt: new Date(), updatedAt: new Date() },
  admin1: { id: "user_admin_1", name: "Admin One", email: "admin@example.com", emailVerified: true, role: "admin", isBlocked: false, createdAt: new Date(), updatedAt: new Date() },
};

vi.mock("../../src/config/auth.js", () => ({
  getAuth: () => ({
    api: {
      getSession: async ({ headers }: { headers: Headers }) => {
        const key = headers.get("x-test-user");
        if (!key || !TEST_USERS[key]) return null;
        const user = TEST_USERS[key];
        return {
          session: { id: `sess_${user.id}`, userId: user.id, expiresAt: new Date(Date.now() + 3600000), token: `tok_${user.id}` },
          user,
        };
      },
    },
  }),
}));

type Doc = Record<string, any>;

const valuesEqual = (a: any, b: any): boolean => {
  if (a instanceof mongoose.Types.ObjectId || b instanceof mongoose.Types.ObjectId) {
    return String(a) === String(b);
  }
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  return a === b;
};

const getByPath = (doc: Doc, path: string): any =>
  path.split(".").reduce((current: any, part: string) => {
    if (Array.isArray(current)) return current.map((entry) => entry?.[part]);
    return current == null ? undefined : current[part];
  }, doc);

const matchesCondition = (docValue: any, cond: any): boolean => {
  if (Array.isArray(docValue)) {
    if (cond && typeof cond === "object" && !(cond instanceof Date) && !(cond instanceof mongoose.Types.ObjectId) && !(cond instanceof RegExp)) {
      return docValue.some((entry) => matchesCondition(entry, cond));
    }
    return docValue.some((entry) => valuesEqual(entry, cond));
  }
  if (cond && typeof cond === "object" && !(cond instanceof Date) && !(cond instanceof mongoose.Types.ObjectId) && !(cond instanceof RegExp)) {
    if ("$in" in cond) return cond.$in.some((v: any) => valuesEqual(docValue, v));
    if ("$ne" in cond) return !valuesEqual(docValue, cond.$ne);
    if ("$regex" in cond) return typeof docValue === "string" && new RegExp(cond.$regex, cond.$options ?? "").test(docValue);
  }
  return valuesEqual(docValue, cond);
};

const matchesFilter = (doc: Doc, filter: Doc = {}): boolean => {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === "$or") {
      if (!(cond as Doc[]).some((branch) => matchesFilter(doc, branch))) return false;
      continue;
    }
    if (!matchesCondition(getByPath(doc, key), cond)) return false;
  }
  return true;
};

const applyUpdate = (doc: Doc, update: Doc) => {
  if (update.$set) Object.assign(doc, update.$set);
  if (update.$unset) for (const key of Object.keys(update.$unset)) delete doc[key];
  doc.updatedAt = new Date();
};

const projectDoc = (doc: Doc, select?: string): Doc => {
  const copy = { ...doc };
  if (!select) return copy;
  const tokens = select.split(/\s+/).filter(Boolean);
  const hasIncludes = tokens.some((t) => !t.startsWith("-") && !t.startsWith("+"));
  if (!hasIncludes) return copy;
  const out: Doc = { _id: copy._id };
  for (const token of tokens) {
    const key = token.replace(/^[+-]/, "");
    if (copy[key] !== undefined) out[key] = copy[key];
  }
  return out;
};

const makeChain = <T>(resolver: (select?: string) => Promise<T> | T) => {
  let selectArg: string | undefined;
  let sortArg: Record<string, 1 | -1> | undefined;
  let skipArg = 0;
  let limitArg: number | undefined;

  const chain: any = {
    select(s: string) { selectArg = s; return chain; },
    session(_session?: unknown) { return chain; },
    sort(s: Record<string, 1 | -1>) { sortArg = s; return chain; },
    skip(n: number) { skipArg = n; return chain; },
    limit(n: number) { limitArg = n; return chain; },
    lean() { return chain; },
    then(onFulfilled: any, onRejected: any) { return Promise.resolve(execute()).then(onFulfilled, onRejected); },
    catch(onRejected: any) { return Promise.resolve(execute()).catch(onRejected); },
  };

  async function execute(): Promise<any> {
    let result: any = await resolver(selectArg);
    if (Array.isArray(result)) {
      if (sortArg) {
        result = [...result].sort((a, b) => {
          for (const [field, dir] of Object.entries(sortArg)) {
            const av = a[field] instanceof Date ? a[field].getTime() : a[field];
            const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
            if (av < bv) return -dir;
            if (av > bv) return dir;
          }
          return 0;
        });
      }
      if (skipArg) result = result.slice(skipArg);
      if (limitArg !== undefined) result = result.slice(0, limitArg);
    }
    return result;
  }
  return chain;
};

let products: Doc[] = [];
let orders: Doc[] = [];
let reviews: Doc[] = [];
let createdAtOffset = 0;

let app: typeof import("../../src/app.js").default;
let Product: typeof import("../../src/modules/products/product.model.js").Product;
let Order: typeof import("../../src/modules/orders/order.model.js").Order;
let Review: typeof import("../../src/modules/reviews/review.model.js").Review;

const seed = () => {
  const p1 = new mongoose.Types.ObjectId();
  const p2 = new mongoose.Types.ObjectId();
  const p3 = new mongoose.Types.ObjectId();
  const now = new Date();
  products = [
    { _id: p1, sellerId: TEST_USERS.seller1.id, name: "UI Kit Pro", slug: "ui-kit-pro", status: "approved", averageRating: 0, totalReviews: 0 },
    { _id: p2, sellerId: TEST_USERS.seller2.id, name: "API Starter", slug: "api-starter", status: "approved", averageRating: 0, totalReviews: 0 },
    { _id: p3, sellerId: TEST_USERS.seller1.id, name: "Pending Pack", slug: "pending-pack", status: "pending", averageRating: 0, totalReviews: 0 },
  ];
  orders = [];
  reviews = [];
  createdAtOffset = 0;
  return { p1: p1.toString(), p2: p2.toString(), p3: p3.toString() };
};

const addOrder = (productId: string, buyerId: string, paymentStatus: string) => {
  const order: Doc = {
    _id: new mongoose.Types.ObjectId(),
    buyerId,
    items: [{ productId }],
    paymentStatus,
    createdAt: new Date(),
  };
  orders.push(order);
  return order;
};

const postReview = (
  productId: string,
  buyerKey = "buyer1",
  body: Record<string, unknown> = {}
) =>
  request(app)
    .post("/api/v1/reviews")
    .set("x-test-user", buyerKey)
    .send({ productId, rating: 5, comment: "Great quality asset", ...body });

beforeAll(async () => {
  const appModule = await import("../../src/app.js");
  app = appModule.default;
  Product = (await import("../../src/modules/products/product.model.js")).Product;
  Order = (await import("../../src/modules/orders/order.model.js")).Order;
  Review = (await import("../../src/modules/reviews/review.model.js")).Review;

  vi.spyOn(Product, "find").mockImplementation(((filter: Doc) =>
    makeChain(() => products.filter((p) => matchesFilter(p, filter)))) as any);
  vi.spyOn(Product, "findOne").mockImplementation(((filter: Doc) =>
    makeChain(() => products.find((p) => matchesFilter(p, filter)) ?? null)) as any);
  vi.spyOn(Product, "updateOne").mockImplementation((async (filter: Doc, update: Doc) => {
    const found = products.find((p) => matchesFilter(p, filter));
    if (!found) return { matchedCount: 0, modifiedCount: 0 };
    applyUpdate(found, update);
    return { matchedCount: 1, modifiedCount: 1 };
  }) as any);

  vi.spyOn(Order, "findOne").mockImplementation(((filter: Doc) =>
    makeChain(() => orders.find((o) => matchesFilter(o, filter)) ?? null)) as any);

  vi.spyOn(Review, "startSession").mockImplementation((() => ({
    withTransaction: async (fn: () => Promise<void>) => fn(),
    endSession: async () => {},
  })) as any);

  vi.spyOn(Review, "find").mockImplementation(((filter: Doc) =>
    makeChain(() => reviews.filter((r) => matchesFilter(r, filter)))) as any);
  vi.spyOn(Review, "findOne").mockImplementation(((filter: Doc) =>
    makeChain(() => reviews.find((r) => matchesFilter(r, filter)) ?? null)) as any);
  vi.spyOn(Review, "findOneAndUpdate").mockImplementation(((filter: Doc, update: Doc) =>
    makeChain(() => {
      const found = reviews.find((r) => matchesFilter(r, filter));
      if (!found) return null;
      applyUpdate(found, update);
      return found;
    })) as any);
  vi.spyOn(Review, "countDocuments").mockImplementation((async (filter: Doc) =>
    reviews.filter((r) => matchesFilter(r, filter)).length) as any);
  vi.spyOn(Review, "deleteOne").mockImplementation((async (filter: Doc) => {
    const idx = reviews.findIndex((r) => matchesFilter(r, filter));
    if (idx === -1) return { deletedCount: 0 };
    reviews.splice(idx, 1);
    return { deletedCount: 1 };
  }) as any);
  vi.spyOn(Review, "create").mockImplementation((async (data: Doc | Doc[]) => {
    const docs = Array.isArray(data) ? data : [data];
    const created: Doc[] = [];
    for (const input of docs) {
      // Enforce the compound unique index { buyerId, productId } and unique orderId.
      if (
        reviews.some(
          (r) =>
            (String(r.buyerId) === String(input.buyerId) &&
              String(r.productId) === String(input.productId)) ||
            String(r.orderId) === String(input.orderId)
        )
      ) {
        const err: any = new Error("E11000 duplicate key error");
        err.code = 11000;
        throw err;
      }
      const now = new Date(Date.now() + ++createdAtOffset);
      const doc: Doc = { _id: new mongoose.Types.ObjectId(), moderationStatus: "visible", createdAt: now, updatedAt: now, ...input };
      reviews.push(doc);
      created.push(doc);
    }
    return Array.isArray(data) ? created : created[0];
  }) as any);
  vi.spyOn(Review, "aggregate").mockImplementation((async (pipeline: Doc[]) => {
    const match = pipeline.find((stage) => stage.$match)?.$match ?? {};
    const matched = reviews.filter((r) => matchesFilter(r, match));
    const counts = new Map<number, number>();
    for (const review of matched) {
      counts.set(review.rating, (counts.get(review.rating) ?? 0) + 1);
    }
    return [...counts.entries()].map(([rating, count]) => ({ _id: rating, count }));
  }) as any);
});

beforeEach(() => {
  seed();
});

describe("Phase 7 — Reviews & Ratings API", () => {
  it("rejects unauthenticated, blocked, non-buyer, and invalid-input submissions", async () => {
    const { p1 } = seed();
    addOrder(p1, TEST_USERS.buyer1.id, "paid");

    const unauth = await postReview(p1, "");
    expect(unauth.status).toBe(401);
    expect((await postReview(p1, "blocked")).status).toBe(403);
    expect((await postReview(p1, "seller1")).status).toBe(403);
    expect((await postReview(p1, "admin1")).status).toBe(403);

    const badRating = await postReview(p1, "buyer1", { rating: 6 });
    expect(badRating.status).toBe(400);
    expect(badRating.body.code).toBe("VALIDATION_ERROR");

    const badComment = await postReview(p1, "buyer1", { comment: "  \u0000  " });
    expect(badComment.status).toBe(400);

    const unknownProduct = await postReview(new mongoose.Types.ObjectId().toString());
    expect(unknownProduct.status).toBe(404);
  });

  it("rejects non-purchasers, unpaid/partial/full refunds, and unapproved products", async () => {
    const { p1, p2, p3 } = seed();
    addOrder(p1, TEST_USERS.buyer1.id, "paid");
    addOrder(p1, TEST_USERS.buyer2.id, "pending");
    addOrder(p2, TEST_USERS.buyer2.id, "partially_refunded");
    addOrder(p3, TEST_USERS.buyer2.id, "paid");

    expect((await postReview(p1, "buyer2")).status).toBe(403);
    expect((await postReview(p2, "buyer2")).body.code).toBe("REVIEW_NOT_ELIGIBLE");
    expect((await postReview(p3, "buyer2")).status).toBe(404);

    const refundOrder = addOrder(p1, TEST_USERS.buyer2.id, "failed");
    expect((await postReview(p1, "buyer2")).status).toBe(403);
    refundOrder.paymentStatus = "refunded";
    expect((await postReview(p1, "buyer2")).status).toBe(403);
  });

  it("creates a review from a paid order, sanitizes text, and syncs rating aggregates", async () => {
    const { p1 } = seed();
    addOrder(p1, TEST_USERS.buyer1.id, "paid");

    const res = await postReview(p1, "buyer1", {
      rating: 4,
      comment: "  Awesome\u0000 asset\n\n\nreally useful  ",
    });
    expect(res.status).toBe(201);
    expect(res.body.data.reviewerName).toBe("Alice Buyer");
    expect(res.body.data.comment).toBe("Awesome asset\n\nreally useful");
    expect(res.body.data.buyerId).toBe(TEST_USERS.buyer1.id);
    expect(res.body.summary).toMatchObject({ averageRating: 4, totalReviews: 1 });
    expect(products[0]).toMatchObject({ averageRating: 4, totalReviews: 1 });

    const publicList = await request(app).get(`/api/v1/reviews/product/${p1}`);
    expect(publicList.status).toBe(200);
    expect(publicList.body.summary.distribution).toMatchObject({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 0 });
    expect(publicList.body.data[0].buyerId).toBeUndefined();
    expect(publicList.body.data[0].reviewerName).toBe("Alice Buyer");
    expect(publicList.body.data[0].orderId).toBeUndefined();
  });

  it("prevents duplicate reviews via 409 and the unique compound constraint", async () => {
    const { p1 } = seed();
    addOrder(p1, TEST_USERS.buyer1.id, "paid");
    expect((await postReview(p1, "buyer1")).status).toBe(201);
    const duplicate = await postReview(p1, "buyer1", { rating: 1, comment: "Another take" });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.code).toBe("DUPLICATE_REVIEW");
    expect(reviews).toHaveLength(1);
    expect(products[0].averageRating).toBe(5);
  });

  it("allows owners to update/delete their own reviews and recomputes ratings", async () => {
    const { p1 } = seed();
    addOrder(p1, TEST_USERS.buyer1.id, "paid");
    addOrder(p1, TEST_USERS.buyer2.id, "paid");
    const first = await postReview(p1, "buyer1", { rating: 5, comment: "First review" });
    const second = await postReview(p1, "buyer2", { rating: 3, comment: "Second review" });
    expect(products[0]).toMatchObject({ averageRating: 4, totalReviews: 2 });

    const id = first.body.data._id;
    const mineForProduct = await request(app)
      .get(`/api/v1/reviews/me?productId=${p1}`)
      .set("x-test-user", "buyer1");
    expect(mineForProduct.status).toBe(200);
    expect(mineForProduct.body.data).toHaveLength(1);
    expect(mineForProduct.body.data[0]._id).toBe(id);
    expect((await request(app).patch(`/api/v1/reviews/${id}`).set("x-test-user", "buyer2").send({ rating: 1 })).status).toBe(403);
    expect((await request(app).delete(`/api/v1/reviews/${id}`).set("x-test-user", "buyer2")).status).toBe(403);
    expect((await request(app).patch(`/api/v1/reviews/${id}`).set("x-test-user", "seller1").send({ rating: 1 })).status).toBe(403);

    const updated = await request(app)
      .patch(`/api/v1/reviews/${id}`)
      .set("x-test-user", "buyer1")
      .send({ rating: 2, comment: "Updated after testing" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.rating).toBe(2);
    expect(updated.body.summary).toMatchObject({ averageRating: 2.5, totalReviews: 2 });

    expect((await request(app).delete(`/api/v1/reviews/${second.body.data._id}`).set("x-test-user", "admin1")).status).toBe(403);
    const deleted = await request(app).delete(`/api/v1/reviews/${id}`).set("x-test-user", "buyer1");
    expect(deleted.status).toBe(200);
    expect(deleted.body.summary).toMatchObject({ averageRating: 3, totalReviews: 1 });
    expect(reviews).toHaveLength(1);

    const mine = await request(app).get("/api/v1/reviews/me").set("x-test-user", "buyer1");
    expect(mine.status).toBe(200);
    expect(mine.body.data).toHaveLength(0);
  });

  it("excludes hidden reviews from public lists and aggregates, records moderation, and supports restore/delete", async () => {
    const { p1 } = seed();
    addOrder(p1, TEST_USERS.buyer1.id, "paid");
    const created = await postReview(p1, "buyer1", { rating: 5, comment: "Original comment" });
    const id = created.body.data._id;

    expect((await request(app).patch(`/api/v1/admin/reviews/${id}/hide`).set("x-test-user", "seller1").send({ reason: "Spammy content" })).status).toBe(403);
    const hidden = await request(app)
      .patch(`/api/v1/admin/reviews/${id}/hide`)
      .set("x-test-user", "admin1")
      .send({ reason: "Inappropriate language" });
    expect(hidden.status).toBe(200);
    expect(hidden.body.data.moderationStatus).toBe("hidden");
    expect(hidden.body.data.moderatedBy).toBe(TEST_USERS.admin1.id);
    expect(hidden.body.data.moderationReason).toBe("Inappropriate language");
    expect(hidden.body.summary).toMatchObject({ averageRating: 0, totalReviews: 0 });
    expect(products[0]).toMatchObject({ averageRating: 0, totalReviews: 0 });

    const publicList = await request(app).get(`/api/v1/reviews/product/${p1}`);
    expect(publicList.body.data).toHaveLength(0);
    expect(publicList.body.summary.totalReviews).toBe(0);

    const ownerList = await request(app).get("/api/v1/reviews/me").set("x-test-user", "buyer1");
    expect(ownerList.body.data[0].moderationStatus).toBe("hidden");
    expect((await request(app).patch(`/api/v1/reviews/${id}`).set("x-test-user", "buyer1").send({ rating: 1 })).body.code).toBe("REVIEW_MODERATED");
    expect((await request(app).delete(`/api/v1/reviews/${id}`).set("x-test-user", "buyer1")).body.code).toBe("REVIEW_MODERATED");

    const adminList = await request(app).get("/api/v1/admin/reviews?moderationStatus=hidden").set("x-test-user", "admin1");
    expect(adminList.status).toBe(200);
    expect(adminList.body.data).toHaveLength(1);
    expect(adminList.body.data[0].moderationReason).toBe("Inappropriate language");

    const detail = await request(app).get(`/api/v1/admin/reviews/${id}`).set("x-test-user", "admin1");
    expect(detail.status).toBe(200);
    expect(detail.body.data.productName).toBe("UI Kit Pro");

    const restored = await request(app).patch(`/api/v1/admin/reviews/${id}/restore`).set("x-test-user", "admin1");
    expect(restored.status).toBe(200);
    expect(restored.body.summary).toMatchObject({ averageRating: 5, totalReviews: 1 });
    expect(products[0]).toMatchObject({ averageRating: 5, totalReviews: 1 });

    const removed = await request(app).delete(`/api/v1/admin/reviews/${id}`).set("x-test-user", "admin1");
    expect(removed.status).toBe(200);
    expect(removed.body.summary).toMatchObject({ averageRating: 0, totalReviews: 0 });
    expect(reviews).toHaveLength(0);
  });

  it("scopes seller reviews to owned products and supports product/rating filters without edit rights", async () => {
    const { p1, p2 } = seed();
    addOrder(p1, TEST_USERS.buyer1.id, "paid");
    addOrder(p1, TEST_USERS.buyer2.id, "paid");
    addOrder(p2, TEST_USERS.buyer1.id, "paid");
    await postReview(p1, "buyer1", { rating: 5, comment: "Great UI kit" });
    await postReview(p1, "buyer2", { rating: 2, comment: "Needs work" });
    const other = await postReview(p2, "buyer1", { rating: 4, comment: "Solid starter" });

    const seller1List = await request(app).get("/api/v1/seller/reviews").set("x-test-user", "seller1");
    expect(seller1List.status).toBe(200);
    expect(seller1List.body.data).toHaveLength(2);
    expect(seller1List.body.products).toHaveLength(2);

    const filtered = await request(app)
      .get(`/api/v1/seller/reviews?productId=${p1}&rating=2`)
      .set("x-test-user", "seller1");
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].rating).toBe(2);

    expect((await request(app).get(`/api/v1/seller/reviews?productId=${p2}`).set("x-test-user", "seller1")).status).toBe(404);
    expect((await request(app).delete(`/api/v1/reviews/${other.body.data._id}`).set("x-test-user", "seller2")).status).toBe(403);
    expect((await request(app).patch(`/api/v1/reviews/${other.body.data._id}`).set("x-test-user", "seller2").send({ rating: 5 })).status).toBe(403);
  });

  it("supports admin search/filtering and public pagination", async () => {
    const { p1 } = seed();
    for (let i = 0; i < 5; i++) {
      const userKey = `buyer${i + 1}`;
      const buyerId = TEST_USERS[userKey].id;
      addOrder(p1, buyerId, "paid");
      await postReview(p1, userKey, { rating: (i % 5) + 1, comment: `Review number ${i + 1}` });
    }
    expect(products[0]).toMatchObject({ averageRating: 3, totalReviews: 5 });

    const page1 = await request(app).get(`/api/v1/reviews/product/${p1}?page=1&limit=2&sort=highest`);
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.meta).toMatchObject({ page: 1, limit: 2, total: 5, totalPages: 3 });
    expect(page1.body.data.map((r: Doc) => r.rating)).toEqual([5, 4]);

    const page3 = await request(app).get(`/api/v1/reviews/product/${p1}?page=3&limit=2&sort=highest`);
    expect(page3.body.data).toHaveLength(1);
    expect(page3.body.data[0].rating).toBe(1);

    const searched = await request(app)
      .get("/api/v1/admin/reviews?q=number%203&rating=3")
      .set("x-test-user", "admin1");
    expect(searched.status).toBe(200);
    expect(searched.body.data).toHaveLength(1);
    expect(searched.body.data[0].comment).toBe("Review number 3");
    expect(searched.body.data[0].buyerId).toBe(TEST_USERS.buyer3.id);

    const invalidLimit = await request(app).get(`/api/v1/reviews/product/${p1}?limit=100`);
    expect(invalidLimit.status).toBe(400);
  });
});
