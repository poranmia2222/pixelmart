import crypto from "node:crypto";
import mongoose, { type ClientSession } from "mongoose";
import type Stripe from "stripe";

import env from "../../config/env.js";
import {
  AppError,
  badRequest,
  conflict,
  forbidden,
  notFound,
} from "../../lib/errors/AppError.js";
import { getPrivateDownloadUrl } from "../../lib/storage.js";
import {
  createStripeCheckoutSession,
  verifyStripeWebhook,
} from "../../lib/stripe.js";
import { Product } from "../products/product.model.js";
import { Order } from "./order.model.js";
import { StripeWebhookEvent } from "./stripeWebhookEvent.model.js";
import type { ListOrdersInput } from "./order.validation.js";

const DOWNLOAD_TTL_SECONDS = 5 * 60;

const isDuplicateKeyError = (error: unknown): error is { code: number } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === 11000;

const withTransaction = async <T>(
  work: (session: ClientSession | null) => Promise<T>
): Promise<T> => {
  const session = await Order.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Transaction numbers are only allowed")) {
      // Local/dev MongoDB can run as a standalone, where sessions are unavailable.
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

const generateOrderNumber = (): string => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(5).toString("hex").toUpperCase();
  return `PM-${date}-${suffix}`;
};

const toPlain = (value: unknown): Record<string, unknown> => {
  if (
    typeof value === "object" &&
    value !== null &&
    "toObject" in value &&
    typeof (value as { toObject: unknown }).toObject === "function"
  ) {
    return (value as { toObject: () => Record<string, unknown> }).toObject();
  }
  return { ...(value as Record<string, unknown>) };
};

const toSafeOrder = (order: unknown) => {
  const plain = toPlain(order);
  delete plain.__v;
  return plain;
};

const appendSessionId = (url: string): string => {
  if (url.includes("{CHECKOUT_SESSION_ID}")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}session_id={CHECKOUT_SESSION_ID}`;
};

const paymentIntentIdFrom = (
  paymentIntent: Stripe.Checkout.Session["payment_intent"]
): string | undefined => {
  if (typeof paymentIntent === "string") return paymentIntent;
  return paymentIntent?.id;
};

const createCheckout = async (buyerId: string, productId: string) => {
  const product = await Product.findOne({ _id: productId, status: "approved" })
    .select("name slug price discountPrice sellerId thumbnail")
    .lean();

  if (!product) {
    throw notFound("Product is not available for purchase");
  }
  if (product.sellerId === buyerId) {
    throw conflict("You cannot purchase your own product", "OWN_PRODUCT");
  }

  const amount = product.discountPrice ?? product.price;
  if (!Number.isInteger(amount) || amount <= 0) {
    throw badRequest("This product cannot be purchased through Stripe");
  }

  const alreadyPurchased = await Order.findOne({
    buyerId,
    "items.productId": productId,
    paymentStatus: "paid",
  })
    .select("_id")
    .lean();
  if (alreadyPurchased) {
    throw conflict("You already purchased this product", "ALREADY_PURCHASED");
  }

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    buyerId,
    sellerId: product.sellerId,
    items: [
      {
        productId: product._id,
        productName: product.name,
        productSlug: product.slug,
        thumbnail: product.thumbnail,
        price: amount,
        quantity: 1,
      },
    ],
    subtotal: amount,
    totalAmount: amount,
    currency: env.STRIPE_CURRENCY,
    paymentStatus: "pending",
    orderStatus: "pending",
  });

  try {
    const stripeSession = await createStripeCheckoutSession({
      orderId: order._id!.toString(),
      orderNumber: order.orderNumber,
      buyerId,
      productId: productId,
      productName: product.name,
      amount,
      currency: env.STRIPE_CURRENCY,
      successUrl: appendSessionId(env.STRIPE_SUCCESS_URL),
      cancelUrl: appendSessionId(env.STRIPE_CANCEL_URL),
    });

    order.stripeCheckoutSessionId = stripeSession.id;
    order.stripePaymentIntentId = paymentIntentIdFrom(stripeSession.payment_intent);
    await order.save();

    return {
      order: toSafeOrder(order),
      checkoutUrl: stripeSession.url,
      sessionId: stripeSession.id,
    };
  } catch (error) {
    await Order.deleteOne({ _id: order._id });
    throw error;
  }
};

const listMyOrders = async (userId: string, options: ListOrdersInput) => {
  const filter: Record<string, unknown> = { buyerId: userId };
  if (options.paymentStatus) filter.paymentStatus = options.paymentStatus;
  if (options.status) filter.orderStatus = options.status;

  const skip = (options.page - 1) * options.limit;
  const sort: Record<string, 1 | -1> =
    options.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
  const [items, total] = await Promise.all([
    Order.find(filter).sort(sort).skip(skip).limit(options.limit).lean(),
    Order.countDocuments(filter),
  ]);

  return {
    items: items.map(toSafeOrder),
    meta: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.ceil(total / options.limit),
    },
  };
};

const getMyOrder = async (userId: string, orderId: string) => {
  const order = await Order.findOne({ _id: orderId, buyerId: userId }).lean();
  if (!order) throw notFound("Order not found");
  return toSafeOrder(order);
};

const getMyPaymentStatus = async (userId: string, orderId: string) => {
  const order = await Order.findOne({ _id: orderId, buyerId: userId })
    .select("paymentStatus orderStatus paidAt failedAt refundedAt updatedAt")
    .lean();
  if (!order) throw notFound("Order not found");
  return toPlain(order);
};

const findOrderForStripe = async (
  identifiers: {
    sessionId?: string;
    paymentIntentId?: string;
    metadataOrderId?: string;
  },
  session: ClientSession | null
) => {
  const filters: Record<string, unknown>[] = [];
  if (identifiers.sessionId) {
    filters.push({ stripeCheckoutSessionId: identifiers.sessionId });
  }
  if (identifiers.paymentIntentId) {
    filters.push({ stripePaymentIntentId: identifiers.paymentIntentId });
  }
  if (
    identifiers.metadataOrderId &&
    mongoose.Types.ObjectId.isValid(identifiers.metadataOrderId)
  ) {
    filters.push({
      _id: identifiers.metadataOrderId,
      ...(identifiers.sessionId
        ? { stripeCheckoutSessionId: identifiers.sessionId }
        : identifiers.paymentIntentId
          ? {
              $or: [
                { stripePaymentIntentId: identifiers.paymentIntentId },
                { stripePaymentIntentId: { $exists: false } },
              ],
            }
          : {}),
    });
  }
  // PaymentIntent/charge events may not include the Checkout Session ID. The
  // order ID in metadata was generated by this server, so it is safe to use as
  // a final fallback for those event types.
  if (
    !identifiers.sessionId &&
    identifiers.metadataOrderId &&
    mongoose.Types.ObjectId.isValid(identifiers.metadataOrderId)
  ) {
    filters.push({ _id: identifiers.metadataOrderId });
  }
  if (!filters.length) return null;

  const query = Order.findOne({ $or: filters });
  if (session) query.session(session);
  return query.lean();
};

const markOrderPaid = async (
  orderId: string,
  paymentIntentId: string | undefined,
  session: ClientSession | null
) => {
  const update: Record<string, unknown> = {
    $set: {
      paymentStatus: "paid",
      orderStatus: "completed",
      paidAt: new Date(),
    },
    $unset: { failureReason: "", failedAt: "" },
  };
  if (paymentIntentId) {
    (update.$set as Record<string, unknown>).stripePaymentIntentId = paymentIntentId;
  }

  const query = Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $ne: "paid" } },
    update,
    { returnDocument: "after" }
  );
  if (session) query.session(session);
  const paidOrder = await query.lean();
  if (!paidOrder) return false;

  const productId = paidOrder.items[0]?.productId;
  if (productId) {
    const salesQuery = Product.updateOne(
      { _id: productId },
      { $inc: { totalSales: 1 } },
      session ? { session } : {}
    );
    await salesQuery;
  }
  return true;
};

const markOrderFailed = async (
  orderId: string,
  reason: string,
  session: ClientSession | null
) => {
  const query = Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: "pending" },
    {
      $set: {
        paymentStatus: "failed",
        orderStatus: "cancelled",
        failedAt: new Date(),
        failureReason: reason,
      },
    },
    { returnDocument: "after" }
  );
  if (session) query.session(session);
  return Boolean(await query.lean());
};

const markOrderRefunded = async (orderId: string, session: ClientSession | null) => {
  const query = Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: "paid" },
    {
      $set: {
        paymentStatus: "refunded",
        orderStatus: "refunded",
        refundedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  if (session) query.session(session);
  return Boolean(await query.lean());
};

const eventIdentifiers = (event: Stripe.Event) => {
  const object = event.data.object as unknown as Record<string, unknown>;
  return {
    sessionId:
      typeof object.id === "string" && object.object === "checkout.session"
        ? object.id
        : typeof object.checkout_session_id === "string"
          ? object.checkout_session_id
          : undefined,
    paymentIntentId:
      typeof object.payment_intent === "string"
        ? object.payment_intent
        : typeof object.payment_intent === "object" &&
            object.payment_intent !== null &&
            "id" in object.payment_intent &&
            typeof (object.payment_intent as { id?: unknown }).id === "string"
          ? ((object.payment_intent as { id: string }).id)
          : typeof object.id === "string" && object.object === "payment_intent"
            ? object.id
            : undefined,
    metadataOrderId:
      typeof object.metadata === "object" &&
      object.metadata !== null &&
      "orderId" in object.metadata &&
      typeof (object.metadata as { orderId?: unknown }).orderId === "string"
        ? (object.metadata as { orderId: string }).orderId
        : undefined,
  };
};

const applyStripeEvent = async (event: Stripe.Event, session: ClientSession | null) => {
  const identifiers = eventIdentifiers(event);

  if (event.type === "checkout.session.completed") {
    const checkoutSession = event.data.object as Stripe.Checkout.Session;
    if (checkoutSession.payment_status !== "paid") return;

    const order = await findOrderForStripe(identifiers, session);
    if (!order) return;

    await markOrderPaid(
      order._id!.toString(),
      paymentIntentIdFrom(checkoutSession.payment_intent),
      session
    );
    return;
  }

  if (event.type === "checkout.session.expired") {
    const order = await findOrderForStripe(identifiers, session);
    if (order) await markOrderFailed(order._id!.toString(), "Checkout session expired", session);
    return;
  }

  if (event.type === "payment_intent.payment_failed") {
    const order = await findOrderForStripe(identifiers, session);
    if (order) await markOrderFailed(order._id!.toString(), "Payment failed", session);
    return;
  }

  if (event.type === "charge.refunded") {
    const order = await findOrderForStripe(identifiers, session);
    if (order) await markOrderRefunded(order._id!.toString(), session);
  }
};

const claimWebhookEvent = async (
  event: Stripe.Event
): Promise<{ duplicate: boolean }> => {
  try {
    const claim = await StripeWebhookEvent.findOneAndUpdate(
      { eventId: event.id, status: { $ne: "processed" } },
      {
        $setOnInsert: {
          eventId: event.id,
          type: event.type,
          status: "processing",
          stripeCreatedAt: new Date(event.created * 1000),
        },
        $inc: { attempts: 1 },
      },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    ).lean();

    return { duplicate: claim === null };
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const existing = await StripeWebhookEvent.findOne({ eventId: event.id })
      .select("status")
      .lean();
    if (existing?.status === "processed") return { duplicate: true };
    await StripeWebhookEvent.updateOne({ eventId: event.id }, { $inc: { attempts: 1 } });
    return { duplicate: false };
  }
};

const processStripeEvent = async (event: Stripe.Event) => {
  const claim = await claimWebhookEvent(event);
  if (claim.duplicate) {
    return { received: true, duplicate: true, eventId: event.id, type: event.type };
  }

  try {
    await withTransaction((session) => applyStripeEvent(event, session));
    await StripeWebhookEvent.updateOne(
      { eventId: event.id, status: { $ne: "processed" } },
      { $set: { status: "processed", processedAt: new Date() } }
    );
    return { received: true, duplicate: false, eventId: event.id, type: event.type };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook processing failed";
    await StripeWebhookEvent.updateOne(
      { eventId: event.id },
      { $set: { status: "failed", lastError: message.slice(0, 300) } }
    );
    throw error;
  }
};

const handleStripeWebhook = async (rawBody: Buffer, signature: string) => {
  const event = verifyStripeWebhook(rawBody, signature);
  return processStripeEvent(event);
};

const hmacToken = (orderId: string, productId: string, expires: number): string =>
  crypto
    .createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(`${orderId}:${productId}:${expires}`)
    .digest("hex");

const getDownloadGrant = async (userId: string, orderId: string) => {
  const order = await Order.findOne({
    _id: orderId,
    buyerId: userId,
    paymentStatus: "paid",
  }).lean();
  if (!order) throw notFound("Purchased order not found");

  const item = order.items[0];
  if (!item) throw notFound("Purchased product not found");

  const product = await Product.findById(item.productId)
    .select("+fileStorageKey name slug fileType fileSize")
    .lean();
  if (!product?.fileStorageKey) {
    throw conflict("No downloadable file is attached to this product", "FILE_NOT_AVAILABLE");
  }

  const expiresAt = new Date(Date.now() + DOWNLOAD_TTL_SECONDS * 1000);
  const expires = Math.floor(expiresAt.getTime() / 1000);
  const token = hmacToken(orderId, item.productId.toString(), expires);
  const extension = product.fileType.replace(/[^a-z0-9]/gi, "").toLowerCase() || "file";

  return {
    orderId,
    orderNumber: order.orderNumber,
    productId: item.productId,
    fileName: `${product.slug}.${extension}`,
    fileType: product.fileType,
    fileSize: product.fileSize,
    downloadUrl: `/api/v1/orders/${orderId}/download/file?token=${token}&expires=${expires}`,
    expiresAt,
  };
};

const assertDownloadToken = (
  orderId: string,
  productId: string,
  expires: string,
  token: string
) => {
  const expiresAt = Number(expires);
  if (!Number.isInteger(expiresAt) || expiresAt * 1000 <= Date.now()) {
    throw new AppError("Download link has expired", 403, "DOWNLOAD_EXPIRED");
  }

  const expected = hmacToken(orderId, productId, expiresAt);
  const actualBuffer = Buffer.from(token, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  if (
    actualBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    throw forbidden("Invalid download link");
  }

  return new Date(expiresAt * 1000);
};

const getDownloadFile = async (
  userId: string,
  orderId: string,
  token: string,
  expires: string
) => {
  const order = await Order.findOne({
    _id: orderId,
    buyerId: userId,
    paymentStatus: "paid",
  }).lean();
  if (!order) throw notFound("Purchased order not found");

  const item = order.items[0];
  if (!item) throw notFound("Purchased product not found");

  const expiresAt = assertDownloadToken(
    orderId,
    item.productId.toString(),
    expires,
    token
  );

  const product = await Product.findById(item.productId)
    .select("+fileStorageKey fileType fileSize name slug")
    .lean();
  if (!product?.fileStorageKey) {
    throw conflict("No downloadable file is attached to this product", "FILE_NOT_AVAILABLE");
  }

  return getPrivateDownloadUrl(product.fileStorageKey, expiresAt);
};

export const orderService = {
  createCheckout,
  listMyOrders,
  getMyOrder,
  getMyPaymentStatus,
  handleStripeWebhook,
  getDownloadGrant,
  getDownloadFile,
};
