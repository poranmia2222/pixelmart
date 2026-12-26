import mongoose from "mongoose";
import Stripe from "stripe";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const WEBHOOK_SECRET = "whsec_test_pixelmart_phase6_secret";
const DOWNLOAD_SECRET = "download_test_secret_pixelmart_phase6_32chars";

// Set required env vars BEFORE importing app/env/stripe modules.
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "mongodb://127.0.0.1:27017/pixelmart-test-mock";
process.env.BETTER_AUTH_SECRET = "better_auth_test_secret_32_characters_long";
process.env.BETTER_AUTH_URL = "http://localhost:5000";
process.env.WEB_URL = "http://localhost:3000";
process.env.TRUSTED_ORIGINS = "http://localhost:3000";
process.env.STRIPE_SECRET_KEY = "sk_test_mock_key_not_real";
process.env.STRIPE_WEBHOOK_SECRET = WEBHOOK_SECRET;
process.env.STRIPE_SUCCESS_URL = "http://localhost:3000/checkout/success";
process.env.STRIPE_CANCEL_URL = "http://localhost:3000/checkout/cancel";
process.env.STRIPE_CURRENCY = "usd";
process.env.DOWNLOAD_TOKEN_SECRET = DOWNLOAD_SECRET;
process.env.STORAGE_ENDPOINT = "";
process.env.STORAGE_REGION = "";
process.env.STORAGE_BUCKET = "";
process.env.STORAGE_ACCESS_KEY_ID = "";
process.env.STORAGE_SECRET_ACCESS_KEY = "";

const mockCreateCheckoutSession = vi.fn();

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
  buyer1: {
    id: "user_buyer_1",
    name: "Buyer One",
    email: "buyer1@example.com",
    emailVerified: true,
    role: "buyer",
    isBlocked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  buyer2: {
    id: "user_buyer_2",
    name: "Buyer Two",
    email: "buyer2@example.com",
    emailVerified: true,
    role: "buyer",
    isBlocked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  blocked: {
    id: "user_blocked_1",
    name: "Blocked User",
    email: "blocked@example.com",
    emailVerified: true,
    role: "buyer",
    isBlocked: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  seller1: {
    id: "user_seller_1",
    name: "Seller One",
    email: "seller1@example.com",
    emailVerified: true,
    role: "seller",
    isBlocked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  seller2: {
    id: "user_seller_2",
    name: "Seller Two",
    email: "seller2@example.com",
    emailVerified: true,
    role: "seller",
    isBlocked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  admin1: {
    id: "user_admin_1",
    name: "Admin One",
    email: "admin1@example.com",
    emailVerified: true,
    role: "admin",
    isBlocked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
};

vi.mock("../../src/lib/stripe.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/lib/stripe.js")>();
  return {
    ...actual,
    createStripeCheckoutSession: mockCreateCheckoutSession,
  };
});

vi.mock("../../src/config/auth.js", () => ({
  getAuth: () => ({
    api: {
      getSession: async ({ headers }: { headers: Headers }) => {
        const key = headers.get("x-test-user");
        if (!key || !TEST_USERS[key]) return null;
        const user = TEST_USERS[key];
        return {
          session: {
            id: `sess_${user.id}`,
            userId: user.id,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
            token: `tok_${user.id}`,
          },
          user,
        };
      },
    },
  }),
}));

type Doc = Record<string, any>;

const getByPath = (doc: Doc, path: string): any => {
  const parts = path.split(".");
  let current: any = doc;
  for (const part of parts) {
    if (Array.isArray(current)) {
      return current.map((entry) => entry?.[part]);
    }
    if (current == null) return undefined;
    current = current[part];
  }
  return current;
};

const valuesEqual = (a: any, b: any): boolean => {
  if (a instanceof mongoose.Types.ObjectId || b instanceof mongoose.Types.ObjectId) {
    return String(a) === String(b);
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  return a === b;
};

const matchesCondition = (docValue: any, cond: any): boolean => {
  if (Array.isArray(docValue)) {
    if (cond && typeof cond === "object" && !(cond instanceof Date) && !(cond instanceof mongoose.Types.ObjectId) && !(cond instanceof RegExp)) {
      return docValue.some((entry) => matchesCondition(entry, cond));
    }
    return docValue.some((entry) => valuesEqual(entry, cond));
  }

  if (
    cond &&
    typeof cond === "object" &&
    !(cond instanceof Date) &&
    !(cond instanceof mongoose.Types.ObjectId) &&
    !(cond instanceof RegExp)
  ) {
    if ("$in" in cond) return cond.$in.some((v: any) => valuesEqual(docValue, v));
    if ("$ne" in cond) return !valuesEqual(docValue, cond.$ne);
    if ("$lt" in cond) {
      if (docValue instanceof Date && cond.$lt instanceof Date) {
        return docValue.getTime() < cond.$lt.getTime();
      }
      return docValue < cond.$lt;
    }
    if ("$gt" in cond) {
      if (docValue instanceof Date && cond.$gt instanceof Date) {
        return docValue.getTime() > cond.$gt.getTime();
      }
      return docValue > cond.$gt;
    }
    if ("$exists" in cond) {
      return cond.$exists ? docValue !== undefined : docValue === undefined;
    }
    if ("$regex" in cond) {
      const re = new RegExp(cond.$regex, cond.$options ?? "");
      return typeof docValue === "string" && re.test(docValue);
    }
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
  if (update.$set) {
    for (const [k, v] of Object.entries(update.$set)) {
      doc[k] = v;
    }
  }
  if (update.$unset) {
    for (const k of Object.keys(update.$unset)) {
      delete doc[k];
    }
  }
  if (update.$inc) {
    for (const [k, v] of Object.entries(update.$inc)) {
      doc[k] = (doc[k] ?? 0) + (v as number);
    }
  }
  doc.updatedAt = new Date();
};

const cloneDoc = (doc: Doc): Doc => {
  const copy: Doc = { ...doc };
  if (Array.isArray(doc.items)) {
    copy.items = doc.items.map((item) => ({ ...item }));
  }
  return copy;
};

const projectDoc = (doc: Doc, select?: string): Doc => {
  const copy = cloneDoc(doc);
  if (!select) {
    return copy;
  }
  const tokens = select.split(/\s+/).filter(Boolean);
  const hasIncludes = tokens.some((t) => !t.startsWith("-") && !t.startsWith("+"));
  if (!hasIncludes) {
    return copy;
  }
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
    select(s: string) {
      selectArg = s;
      return chain;
    },
    sort(s: Record<string, 1 | -1>) {
      sortArg = s;
      return chain;
    },
    skip(n: number) {
      skipArg = n;
      return chain;
    },
    limit(n: number) {
      limitArg = n;
      return chain;
    },
    session() {
      return chain;
    },
    lean() {
      return execute();
    },
    then(onFulfilled: any, onRejected: any) {
      return Promise.resolve(execute()).then(onFulfilled, onRejected);
    },
    catch(onRejected: any) {
      return Promise.resolve(execute()).catch(onRejected);
    },
  };

  async function execute(): Promise<any> {
    let result: any = await resolver(selectArg);
    if (Array.isArray(result)) {
      if (sortArg) {
        const [[field, dir]] = Object.entries(sortArg);
        result = [...result].sort((a, b) => {
          const av = a[field] instanceof Date ? a[field].getTime() : a[field];
          const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
          return av < bv ? -dir : av > bv ? dir : 0;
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
let webhookEvents: Doc[] = [];
let failNextOrderSave = false;
let simulateWebhookDelayMs = 0;
let seq = 0;

let app: typeof import("../../src/app.js").default;
let Product: typeof import("../../src/modules/products/product.model.js").Product;
let Order: typeof import("../../src/modules/orders/order.model.js").Order;
let StripeWebhookEvent: typeof import("../../src/modules/orders/stripeWebhookEvent.model.js").StripeWebhookEvent;

const makeOrderInstance = (doc: Doc) => {
  const inst: any = cloneDoc(doc);
  inst.toObject = () => {
    const plain = cloneDoc(inst);
    delete plain.toObject;
    delete plain.save;
    return plain;
  };
  inst.save = async () => {
    if (failNextOrderSave) {
      failNextOrderSave = false;
      throw new Error("Simulated save failure after Stripe session created");
    }
    const target = orders.find((o) => valuesEqual(o._id, inst._id));
    if (target) {
      Object.assign(target, inst.toObject(), { updatedAt: new Date() });
    }
    return inst;
  };
  return inst;
};

const signWebhook = (event: Record<string, any>) => {
  const payload = JSON.stringify(event);
  const header = Stripe.webhooks.generateTestHeaderString({
    payload,
    secret: WEBHOOK_SECRET,
  });
  return { payload, header };
};

const seedProducts = () => {
  const p1 = new mongoose.Types.ObjectId();
  const p2 = new mongoose.Types.ObjectId();
  const pPending = new mongoose.Types.ObjectId();
  products = [
    {
      _id: p1,
      sellerId: TEST_USERS.seller1.id,
      name: "UI Kit Pro",
      slug: "ui-kit-pro",
      price: 2500,
      discountPrice: 1999,
      thumbnail: "https://example.com/ui-kit.png",
      fileStorageKey: "private/ui-kit-pro.zip",
      fileType: "application/zip",
      fileSize: 102400,
      status: "approved",
      totalSales: 0,
    },
    {
      _id: p2,
      sellerId: TEST_USERS.seller2.id,
      name: "API Boilerplate",
      slug: "api-boilerplate",
      price: 5000,
      thumbnail: "https://example.com/api.png",
      fileStorageKey: "private/api-boilerplate.pdf",
      fileType: "application/pdf",
      fileSize: 51200,
      status: "approved",
      totalSales: 0,
    },
    {
      _id: pPending,
      sellerId: TEST_USERS.seller1.id,
      name: "Unapproved Pack",
      slug: "unapproved-pack",
      price: 1500,
      thumbnail: "https://example.com/pending.png",
      fileStorageKey: "private/unapproved.zip",
      fileType: "application/zip",
      fileSize: 2048,
      status: "pending",
      totalSales: 0,
    },
  ];
  return { p1, p2, pPending };
};

const createCheckoutOrder = async (productId: string, buyerKey = "buyer1") => {
  const sessionId = `cs_test_${++seq}`;
  mockCreateCheckoutSession.mockImplementationOnce(async (input: any) => ({
    id: sessionId,
    url: `https://checkout.stripe.test/pay/${sessionId}`,
    payment_intent: null,
    metadata: {
      orderId: input.orderId,
      orderNumber: input.orderNumber,
      productId: input.productId,
    },
  }));
  const res = await request(app)
    .post("/api/v1/orders/checkout")
    .set("x-test-user", buyerKey)
    .send({ productId });
  return { res, sessionId };
};

const sendCompletedWebhook = (
  eventId: string,
  order: Doc,
  overrides: Record<string, any> = {},
  type = "checkout.session.completed"
) => {
  const event = {
    id: eventId,
    object: "event",
    created: Math.floor(Date.now() / 1000),
    type,
    data: {
      object: {
        id: order.stripeCheckoutSessionId,
        object: "checkout.session",
        payment_status: "paid",
        payment_intent: `pi_test_${order._id.toString()}`,
        amount_total: order.totalAmount,
        currency: order.currency,
        client_reference_id: order._id.toString(),
        metadata: {
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          productId: order.items[0].productId.toString(),
        },
        ...overrides,
      },
    },
  };
  const { payload, header } = signWebhook(event);
  return request(app)
    .post("/api/v1/orders/webhook/stripe")
    .set("Content-Type", "application/json")
    .set("stripe-signature", header)
    .send(payload);
};

const sendRefundWebhook = (
  eventId: string,
  order: Doc,
  opts: { amountRefunded: number; refunded: boolean; chargeId?: string; currency?: string }
) => {
  const event = {
    id: eventId,
    object: "event",
    created: Math.floor(Date.now() / 1000),
    type: "charge.refunded",
    data: {
      object: {
        id: opts.chargeId ?? `ch_test_${eventId}`,
        object: "charge",
        payment_intent: order.stripePaymentIntentId,
        currency: opts.currency ?? order.currency,
        amount: order.totalAmount,
        amount_refunded: opts.amountRefunded,
        refunded: opts.refunded,
        metadata: {},
      },
    },
  };
  const { payload, header } = signWebhook(event);
  return request(app)
    .post("/api/v1/orders/webhook/stripe")
    .set("Content-Type", "application/json")
    .set("stripe-signature", header)
    .send(payload);
};

beforeAll(async () => {
  app = (await import("../../src/app.js")).default;
  Product = (await import("../../src/modules/products/product.model.js")).Product;
  Order = (await import("../../src/modules/orders/order.model.js")).Order;
  StripeWebhookEvent = (
    await import("../../src/modules/orders/stripeWebhookEvent.model.js")
  ).StripeWebhookEvent;

  vi.spyOn(Product, "findOne").mockImplementation(((filter: Doc) =>
    makeChain((select) => {
      const found = products.find((p) => matchesFilter(p, filter));
      return found ? projectDoc(found, select) : null;
    })) as any);

  vi.spyOn(Product, "findById").mockImplementation(((id: any) =>
    makeChain((select) => {
      const found = products.find((p) => valuesEqual(p._id, id));
      return found ? projectDoc(found, select) : null;
    })) as any);

  vi.spyOn(Product, "updateOne").mockImplementation((async (filter: Doc, update: Doc) => {
    const found = products.find((p) => matchesFilter(p, filter));
    if (!found) return { matchedCount: 0, modifiedCount: 0 };
    applyUpdate(found, update);
    return { matchedCount: 1, modifiedCount: 1 };
  }) as any);

  vi.spyOn(Order, "startSession").mockImplementation((async () => ({
    withTransaction: async (fn: () => Promise<void>) => fn(),
    endSession: async () => undefined,
  })) as any);

  vi.spyOn(Order, "create").mockImplementation((async (data: Doc) => {
    const now = new Date();
    const doc: Doc = {
      _id: new mongoose.Types.ObjectId(),
      refundedAmount: 0,
      createdAt: new Date(now.getTime() + ++seq),
      updatedAt: now,
      ...cloneDoc(data),
    };
    orders.push(doc);
    return makeOrderInstance(doc);
  }) as any);

  vi.spyOn(Order, "findOne").mockImplementation(((filter: Doc) =>
    makeChain((select) => {
      const found = orders.find((o) => matchesFilter(o, filter));
      return found ? projectDoc(found, select) : null;
    })) as any);

  vi.spyOn(Order, "findById").mockImplementation(((id: any) =>
    makeChain((select) => {
      const found = orders.find((o) => valuesEqual(o._id, id));
      return found ? projectDoc(found, select) : null;
    })) as any);

  vi.spyOn(Order, "find").mockImplementation(((filter: Doc) =>
    makeChain((select) =>
      orders.filter((o) => matchesFilter(o, filter)).map((o) => projectDoc(o, select))
    )) as any);

  const resolveAggExpr = (doc: Doc, expr: any): any => {
    if (typeof expr === "string" && expr.startsWith("$")) {
      return getByPath(doc, expr.slice(1));
    }
    if (expr && typeof expr === "object") {
      if (Array.isArray(expr.$ifNull)) {
        const value = resolveAggExpr(doc, expr.$ifNull[0]);
        return value === null || value === undefined ? resolveAggExpr(doc, expr.$ifNull[1]) : value;
      }
      if (Array.isArray(expr.$min)) {
        return Math.min(...expr.$min.map((item: any) => Number(resolveAggExpr(doc, item) ?? 0)));
      }
      if (Array.isArray(expr.$max)) {
        return Math.max(...expr.$max.map((item: any) => Number(resolveAggExpr(doc, item) ?? 0)));
      }
    }
    return expr;
  };

  vi.spyOn(Order, "aggregate").mockImplementation((async (pipeline: Doc[]) => {
    const match = pipeline.find((stage) => stage.$match)?.$match ?? {};
    const group = pipeline.find((stage) => stage.$group)?.$group;
    const filtered = orders.filter((o) => matchesFilter(o, match));
    if (!group) return filtered;

    const grouped = new Map<string, Doc>();
    for (const doc of filtered) {
      const id: Doc = {};
      for (const [key, expr] of Object.entries(group._id)) {
        id[key] = resolveAggExpr(doc, expr);
      }
      const key = JSON.stringify(id);
      const entry = grouped.get(key) ?? {
        _id: id,
        count: 0,
        platformFee: 0,
        sellerEarning: 0,
      };
      entry.count += 1;
      entry.platformFee += Number(doc.platformFee ?? 0);
      entry.sellerEarning += Number(doc.sellerEarning ?? 0);
      grouped.set(key, entry);
    }
    return Array.from(grouped.values());
  }) as any);

  vi.spyOn(Order, "countDocuments").mockImplementation((async (filter: Doc) =>
    orders.filter((o) => matchesFilter(o, filter)).length) as any);

  vi.spyOn(Order, "findOneAndUpdate").mockImplementation(((filter: Doc, update: Doc) =>
    makeChain((select) => {
      const found = orders.find((o) => matchesFilter(o, filter));
      if (!found) return null;
      applyUpdate(found, update);
      return projectDoc(found, select);
    })) as any);

  vi.spyOn(Order, "updateOne").mockImplementation((async (filter: Doc, update: Doc) => {
    const found = orders.find((o) => matchesFilter(o, filter));
    if (!found) return { matchedCount: 0, modifiedCount: 0 };
    applyUpdate(found, update);
    return { matchedCount: 1, modifiedCount: 1 };
  }) as any);

  vi.spyOn(Order, "deleteOne").mockImplementation((async (filter: Doc) => {
    const idx = orders.findIndex((o) => matchesFilter(o, filter));
    if (idx === -1) return { deletedCount: 0 };
    orders.splice(idx, 1);
    return { deletedCount: 1 };
  }) as any);

  vi.spyOn(StripeWebhookEvent, "findOne").mockImplementation(((filter: Doc) =>
    makeChain((select) => {
      const found = webhookEvents.find((e) => matchesFilter(e, filter));
      return found ? projectDoc(found, select) : null;
    })) as any);

  vi.spyOn(StripeWebhookEvent, "findOneAndUpdate").mockImplementation(((filter: Doc, update: Doc) =>
    makeChain((select) => {
      const found = webhookEvents.find((e) => matchesFilter(e, filter));
      if (!found) return null;
      applyUpdate(found, update);
      return projectDoc(found, select);
    })) as any);

  vi.spyOn(StripeWebhookEvent, "create").mockImplementation((async (data: Doc) => {
    if (simulateWebhookDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, simulateWebhookDelayMs));
    }
    if (webhookEvents.some((e) => e.eventId === data.eventId)) {
      const err: any = new Error("E11000 duplicate key error");
      err.code = 11000;
      throw err;
    }
    const now = new Date();
    const doc: Doc = {
      _id: new mongoose.Types.ObjectId(),
      createdAt: now,
      updatedAt: now,
      ...data,
    };
    webhookEvents.push(doc);
    return doc;
  }) as any);

  vi.spyOn(StripeWebhookEvent, "updateOne").mockImplementation((async (filter: Doc, update: Doc) => {
    const found = webhookEvents.find((e) => matchesFilter(e, filter));
    if (!found) return { matchedCount: 0, modifiedCount: 0 };
    applyUpdate(found, update);
    return { matchedCount: 1, modifiedCount: 1 };
  }) as any);
});

beforeEach(() => {
  orders = [];
  webhookEvents = [];
  failNextOrderSave = false;
  simulateWebhookDelayMs = 0;
  mockCreateCheckoutSession.mockReset();
});

describe("Phase 6 — Orders & Stripe Payments API", () => {
  it("validates checkout body strictly and enforces auth and blocked user checks", async () => {
    const { p1 } = seedProducts();

    const unauth = await request(app)
      .post("/api/v1/orders/checkout")
      .send({ productId: p1.toString() });
    expect(unauth.status).toBe(401);

    const blocked = await request(app)
      .post("/api/v1/orders/checkout")
      .set("x-test-user", "blocked")
      .send({ productId: p1.toString() });
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe("ACCOUNT_BLOCKED");

    const invalidId = await request(app)
      .post("/api/v1/orders/checkout")
      .set("x-test-user", "buyer1")
      .send({ productId: "not-an-object-id" });
    expect(invalidId.status).toBe(400);

    const injectedPrice = await request(app)
      .post("/api/v1/orders/checkout")
      .set("x-test-user", "buyer1")
      .send({ productId: p1.toString(), price: 1, platformFee: 0 });
    expect(injectedPrice.status).toBe(400);
    expect(mockCreateCheckoutSession).not.toHaveBeenCalled();
  });

  it("computes server-side price, 10%/90% split, and passes Stripe idempotencyKey", async () => {
    const { p1 } = seedProducts();
    const { res, sessionId } = await createCheckoutOrder(p1.toString(), "buyer1");

    expect(res.status).toBe(201);
    expect(res.body.data.sessionId).toBe(sessionId);
    expect(res.body.data.order.totalAmount).toBe(1999);
    expect(res.body.data.order.platformFee).toBe(200);
    expect(res.body.data.order.sellerEarning).toBe(1799);
    expect(
      res.body.data.order.platformFee + res.body.data.order.sellerEarning
    ).toBe(res.body.data.order.totalAmount);
    expect(res.body.data.order.refundedAmount).toBe(0);
    expect(res.body.data.order.paymentStatus).toBe("pending");
    expect(res.body.data.order.stripePaymentIntentId).toBeUndefined();

    expect(mockCreateCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 1999,
        currency: "usd",
        productId: p1.toString(),
        idempotencyKey: `checkout:${res.body.data.order._id}`,
      })
    );
  });

  it("blocks unapproved products, own-product purchases, and duplicate paid purchases", async () => {
    const { p1, pPending } = seedProducts();

    const pendingRes = await request(app)
      .post("/api/v1/orders/checkout")
      .set("x-test-user", "buyer1")
      .send({ productId: pPending.toString() });
    expect(pendingRes.status).toBe(404);

    const ownRes = await request(app)
      .post("/api/v1/orders/checkout")
      .set("x-test-user", "seller1")
      .send({ productId: p1.toString() });
    expect(ownRes.status).toBe(409);
    expect(ownRes.body.code).toBe("OWN_PRODUCT");

    await createCheckoutOrder(p1.toString(), "buyer1");
    await sendCompletedWebhook("evt_paid_dup_check", orders[0]);

    const dupRes = await request(app)
      .post("/api/v1/orders/checkout")
      .set("x-test-user", "buyer1")
      .send({ productId: p1.toString() });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.code).toBe("ALREADY_PURCHASED");
  });

  it("deletes order if Stripe fails before session creation, but preserves order if save() fails after", async () => {
    const { p1 } = seedProducts();

    mockCreateCheckoutSession.mockRejectedValueOnce(new Error("Stripe down"));
    const failStripe = await request(app)
      .post("/api/v1/orders/checkout")
      .set("x-test-user", "buyer1")
      .send({ productId: p1.toString() });
    expect(failStripe.status).toBe(500);
    expect(orders.length).toBe(0);

    failNextOrderSave = true;
    const { res, sessionId } = await createCheckoutOrder(p1.toString(), "buyer1");
    expect(res.status).toBe(201);
    expect(orders.length).toBe(1);
    expect(orders[0].stripeCheckoutSessionId).toBe(sessionId);
  });

  it("verifies Stripe webhook signature and rejects missing/invalid signatures", async () => {
    const missing = await request(app)
      .post("/api/v1/orders/webhook/stripe")
      .set("Content-Type", "application/json")
      .send("{}");
    expect(missing.status).toBe(400);

    const invalid = await request(app)
      .post("/api/v1/orders/webhook/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", "t=123,v1=bad")
      .send("{}");
    expect(invalid.status).toBe(400);
    expect(invalid.body.code).toBe("INVALID_WEBHOOK_SIGNATURE");
  });

  it("rejects checkout webhooks with mismatched amount, currency, orderId, or reference", async () => {
    const { p1 } = seedProducts();
    await createCheckoutOrder(p1.toString(), "buyer1");
    const order = orders[0];

    const badAmount = await sendCompletedWebhook("evt_bad_amt", order, {
      amount_total: 100,
    });
    expect(badAmount.status).toBe(400);
    expect(badAmount.body.code).toBe("PAYMENT_MISMATCH");

    const badCurrency = await sendCompletedWebhook("evt_bad_cur", order, {
      currency: "eur",
    });
    expect(badCurrency.status).toBe(400);
    expect(badCurrency.body.code).toBe("PAYMENT_MISMATCH");

    const badOrderMetadata = await sendCompletedWebhook("evt_bad_order_meta", order, {
      metadata: {
        orderId: new mongoose.Types.ObjectId().toString(),
      },
    });
    expect(badOrderMetadata.status).toBe(400);
    expect(badOrderMetadata.body.code).toBe("PAYMENT_MISMATCH");

    const badRef = await sendCompletedWebhook("evt_bad_ref", order, {
      client_reference_id: new mongoose.Types.ObjectId().toString(),
    });
    expect(badRef.status).toBe(400);
    expect(badRef.body.code).toBe("PAYMENT_MISMATCH");

    expect(order.paymentStatus).toBe("pending");
    expect(products[0].totalSales).toBe(0);
  });

  it("settles legacy checkout sessions whose stale buyer metadata differs from the order", async () => {
    const { p1 } = seedProducts();
    await createCheckoutOrder(p1.toString(), "buyer1");
    const order = orders[0];

    const legacy = await sendCompletedWebhook("evt_legacy_buyer_meta", order, {
      metadata: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        buyerId: TEST_USERS.buyer2.id,
        productId: order.items[0].productId.toString(),
      },
    });
    expect(legacy.status).toBe(200);
    expect(order.paymentStatus).toBe("paid");
    expect(products[0].totalSales).toBe(1);
  });

  it("handles duplicate and concurrent webhook deliveries without double-incrementing totalSales", async () => {
    const { p1 } = seedProducts();
    await createCheckoutOrder(p1.toString(), "buyer1");
    const order = orders[0];

    simulateWebhookDelayMs = 25;
    const [r1, r2] = await Promise.all([
      sendCompletedWebhook("evt_concurrent_1", order),
      sendCompletedWebhook("evt_concurrent_1", order),
    ]);
    simulateWebhookDelayMs = 0;

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    const dupFlags = [r1.body.data.duplicate, r2.body.data.duplicate].sort();
    expect(dupFlags).toEqual([false, true]);
    expect(order.paymentStatus).toBe("paid");
    expect(products[0].totalSales).toBe(1);

    const replay = await sendCompletedWebhook("evt_concurrent_1", order);
    expect(replay.status).toBe(200);
    expect(replay.body.data.duplicate).toBe(true);
    expect(products[0].totalSales).toBe(1);
  });

  it("handles async checkout payment success and failure events", async () => {
    const { p1, p2 } = seedProducts();
    await createCheckoutOrder(p1.toString(), "buyer1");
    await createCheckoutOrder(p2.toString(), "buyer2");
    const [o1, o2] = orders;

    const unpaidComplete = await sendCompletedWebhook("evt_async_unpaid", o1, {
      payment_status: "unpaid",
    });
    expect(unpaidComplete.status).toBe(200);
    expect(o1.paymentStatus).toBe("pending");

    const asyncOk = await sendCompletedWebhook(
      "evt_async_ok",
      o1,
      { payment_status: "paid" },
      "checkout.session.async_payment_succeeded"
    );
    expect(asyncOk.status).toBe(200);
    expect(o1.paymentStatus).toBe("paid");
    expect(o1.orderStatus).toBe("completed");
    expect(products[0].totalSales).toBe(1);

    const asyncFail = await sendCompletedWebhook(
      "evt_async_fail",
      o2,
      { payment_status: "unpaid" },
      "checkout.session.async_payment_failed"
    );
    expect(asyncFail.status).toBe(200);
    expect(o2.paymentStatus).toBe("failed");
    expect(o2.orderStatus).toBe("cancelled");
    expect(products[1].totalSales).toBe(0);
  });

  it("distinguishes partial vs full refunds, prevents double decrements, and blocks refund-before-completed replay", async () => {
    const { p1 } = seedProducts();
    await createCheckoutOrder(p1.toString(), "buyer1");
    const order = orders[0];

    await sendCompletedWebhook("evt_pay_for_refund", order);
    expect(order.paymentStatus).toBe("paid");
    expect(products[0].totalSales).toBe(1);

    // Partial refund: 500 of 1999
    const partial1 = await sendRefundWebhook("evt_part_1", order, {
      amountRefunded: 500,
      refunded: false,
    });
    expect(partial1.status).toBe(200);
    expect(order.paymentStatus).toBe("partially_refunded");
    expect(order.orderStatus).toBe("completed");
    expect(order.refundedAmount).toBe(500);
    expect(order.partialRefundedAt).toBeInstanceOf(Date);
    expect(order.refundedAt).toBeUndefined();
    expect(products[0].totalSales).toBe(1);

    // Out-of-order smaller partial refund must not overwrite refundedAmount downwards
    await sendRefundWebhook("evt_part_older", order, {
      amountRefunded: 200,
      refunded: false,
    });
    expect(order.refundedAmount).toBe(500);

    // Larger partial refund updates cumulative refundedAmount
    await sendRefundWebhook("evt_part_2", order, {
      amountRefunded: 900,
      refunded: false,
    });
    expect(order.paymentStatus).toBe("partially_refunded");
    expect(order.orderStatus).toBe("completed");
    expect(order.refundedAmount).toBe(900);
    expect(products[0].totalSales).toBe(1);

    // Full refund transitions partially_refunded -> refunded and decrements totalSales once
    const full1 = await sendRefundWebhook("evt_full_1", order, {
      amountRefunded: 1999,
      refunded: true,
    });
    expect(full1.status).toBe(200);
    expect(order.paymentStatus).toBe("refunded");
    expect(order.orderStatus).toBe("refunded");
    expect(order.refundedAmount).toBe(1999);
    expect(order.refundedAt).toBeInstanceOf(Date);
    expect(products[0].totalSales).toBe(0);

    // Duplicate full refund with a NEW event ID must not decrement again
    await sendRefundWebhook("evt_full_2", order, {
      amountRefunded: 1999,
      refunded: true,
    });
    expect(products[0].totalSales).toBe(0);

    // Delayed/replayed completed event MUST NOT revert refunded -> paid or increment totalSales
    await sendCompletedWebhook("evt_delayed_complete", order);
    expect(order.paymentStatus).toBe("refunded");
    expect(order.orderStatus).toBe("refunded");
    expect(products[0].totalSales).toBe(0);
  });

  it("enforces checkout session lookup ownership and hides private Stripe fields", async () => {
    const { p1 } = seedProducts();
    const { sessionId } = await createCheckoutOrder(p1.toString(), "buyer1");
    await sendCompletedWebhook("evt_session_lookup", orders[0]);

    const unauth = await request(app).get(`/api/v1/orders/session/${sessionId}`);
    expect(unauth.status).toBe(401);

    const otherBuyer = await request(app)
      .get(`/api/v1/orders/session/${sessionId}`)
      .set("x-test-user", "buyer2");
    expect(otherBuyer.status).toBe(404);

    const owner = await request(app)
      .get(`/api/v1/orders/session/${sessionId}`)
      .set("x-test-user", "buyer1");
    expect(owner.status).toBe(200);
    expect(owner.body.data.paymentStatus).toBe("paid");
    expect(owner.body.data.stripeCheckoutSessionId).toBe(sessionId);
    expect(owner.body.data.stripePaymentIntentId).toBeUndefined();
    expect(owner.body.data.stripeChargeId).toBeUndefined();
  });

  it("isolates seller orders and summarizes paid, partially refunded, refunded, pending, and failed earnings", async () => {
    const { p1, p2 } = seedProducts();

    // Seller 1 paid order (1999 -> fee 200, earning 1799)
    await createCheckoutOrder(p1.toString(), "buyer1");
    await sendCompletedWebhook("evt_s1_paid", orders[0]);

    // Seller 1 partially refunded order (1999, refunded 999 -> remaining 1000 -> fee 100, earning 900)
    await createCheckoutOrder(p1.toString(), "buyer2");
    await sendCompletedWebhook("evt_s1_part_pay", orders[1]);
    await sendRefundWebhook("evt_s1_part_ref", orders[1], {
      amountRefunded: 999,
      refunded: false,
    });

    // Seller 1 pending order
    await createCheckoutOrder(p1.toString(), "seller2");

    // Seller 2 paid order (must NOT appear in Seller 1 views)
    await createCheckoutOrder(p2.toString(), "buyer1");
    await sendCompletedWebhook("evt_s2_paid", orders[3]);

    const buyerForbidden = await request(app)
      .get("/api/v1/seller/orders")
      .set("x-test-user", "buyer1");
    expect(buyerForbidden.status).toBe(403);

    const s1Orders = await request(app)
      .get("/api/v1/seller/orders")
      .set("x-test-user", "seller1");
    expect(s1Orders.status).toBe(200);
    expect(s1Orders.body.data.length).toBe(3);
    expect(
      s1Orders.body.data.every((o: Doc) => o.sellerId === TEST_USERS.seller1.id)
    ).toBe(true);

    const s1Earnings = await request(app)
      .get("/api/v1/seller/earnings")
      .set("x-test-user", "seller1");
    expect(s1Earnings.status).toBe(200);
    expect(s1Earnings.body.data.paid).toEqual({
      count: 1,
      grossAmount: 1999,
      platformFee: 200,
      sellerEarning: 1799,
    });
    expect(s1Earnings.body.data.partiallyRefunded).toEqual({
      count: 1,
      grossAmount: 1999,
      refundedAmount: 999,
      netGrossAmount: 1000,
      netPlatformFee: 100,
      netSellerEarning: 900,
    });
    expect(s1Earnings.body.data.pending.count).toBe(1);
    expect(s1Earnings.body.data.totals.netGrossAmount).toBe(2999);
    expect(s1Earnings.body.data.totals.netPlatformFee).toBe(300);
    expect(s1Earnings.body.data.totals.netSellerEarning).toBe(2699);
    expect(
      s1Earnings.body.data.totals.netPlatformFee +
        s1Earnings.body.data.totals.netSellerEarning
    ).toBe(s1Earnings.body.data.totals.netGrossAmount);
  });

  it("enforces admin authorization and supports order filters/detail", async () => {
    const { p1, p2 } = seedProducts();
    await createCheckoutOrder(p1.toString(), "buyer1");
    await sendCompletedWebhook("evt_adm_1", orders[0]);
    await createCheckoutOrder(p2.toString(), "buyer2");

    expect(
      (await request(app).get("/api/v1/admin/orders").set("x-test-user", "buyer1")).status
    ).toBe(403);
    expect(
      (await request(app).get("/api/v1/admin/orders").set("x-test-user", "seller1")).status
    ).toBe(403);

    const listAll = await request(app)
      .get("/api/v1/admin/orders")
      .set("x-test-user", "admin1");
    expect(listAll.status).toBe(200);
    expect(listAll.body.data.length).toBe(2);

    const filtered = await request(app)
      .get(`/api/v1/admin/orders?sellerId=${TEST_USERS.seller1.id}&paymentStatus=paid`)
      .set("x-test-user", "admin1");
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.length).toBe(1);
    expect(filtered.body.data[0].stripePaymentIntentId).toBeDefined();

    const detail = await request(app)
      .get(`/api/v1/admin/orders/${orders[0]._id.toString()}`)
      .set("x-test-user", "admin1");
    expect(detail.status).toBe(200);
    expect(detail.body.data.orderNumber).toBe(orders[0].orderNumber);
  });

  it("enforces download grant access control, buyer-bound tokens, MIME extensions, and 503 storage placeholder", async () => {
    const { p1 } = seedProducts();
    await createCheckoutOrder(p1.toString(), "buyer1");
    const order = orders[0];
    const orderId = order._id.toString();

    // Unpaid cannot get grant
    const unpaidGrant = await request(app)
      .get(`/api/v1/orders/${orderId}/download`)
      .set("x-test-user", "buyer1");
    expect(unpaidGrant.status).toBe(404);

    await sendCompletedWebhook("evt_dl_pay", order);

    // Non-owner cannot get grant
    const otherGrant = await request(app)
      .get(`/api/v1/orders/${orderId}/download`)
      .set("x-test-user", "buyer2");
    expect(otherGrant.status).toBe(404);

    // Owner gets grant with clean .zip extension and no storage key leak
    const grant = await request(app)
      .get(`/api/v1/orders/${orderId}/download`)
      .set("x-test-user", "buyer1");
    expect(grant.status).toBe(200);
    expect(grant.body.data.fileName).toBe("ui-kit-pro.zip");
    expect(grant.body.data.fileStorageKey).toBeUndefined();

    const downloadUrl: string = grant.body.data.downloadUrl;
    const urlObj = new URL(`http://localhost${downloadUrl}`);
    const token = urlObj.searchParams.get("token")!;
    const expires = urlObj.searchParams.get("expires")!;

    // Tampered token denied
    const badToken = await request(app)
      .get(`/api/v1/orders/${orderId}/download/file?token=${"0".repeat(token.length)}&expires=${expires}`)
      .set("x-test-user", "buyer1");
    expect(badToken.status).toBe(403);

    // Expired token denied
    const expired = await request(app)
      .get(`/api/v1/orders/${orderId}/download/file?token=${token}&expires=${Math.floor(Date.now() / 1000) - 10}`)
      .set("x-test-user", "buyer1");
    expect(expired.status).toBe(403);
    expect(expired.body.code).toBe("DOWNLOAD_EXPIRED");

    // Different buyer denied even with valid token
    const stolenLink = await request(app)
      .get(downloadUrl)
      .set("x-test-user", "buyer2");
    expect(stolenLink.status).toBe(404);

    // Valid owner request reaches storage placeholder -> 503 STORAGE_NOT_CONFIGURED
    const storageStub = await request(app)
      .get(downloadUrl)
      .set("x-test-user", "buyer1");
    expect(storageStub.status).toBe(503);
    expect(storageStub.body.code).toBe("STORAGE_NOT_CONFIGURED");

    // Full refund revokes future download grants
    await sendRefundWebhook("evt_dl_refund", order, {
      amountRefunded: 1999,
      refunded: true,
    });
    const afterRefund = await request(app)
      .get(`/api/v1/orders/${orderId}/download`)
      .set("x-test-user", "buyer1");
    expect(afterRefund.status).toBe(404);
  });
});
