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
  retrieveStripeCheckoutSession,
  verifyStripeWebhook,
} from "../../lib/stripe.js";
import { Product } from "../products/product.model.js";
import { Order } from "./order.model.js";
import { StripeWebhookEvent } from "./stripeWebhookEvent.model.js";
import type {
  AdminListOrdersInput,
  ListOrdersInput,
  SellerListOrdersInput,
} from "./order.validation.js";

const DOWNLOAD_TTL_SECONDS = 5 * 60;
const WEBHOOK_PROCESSING_LEASE_MS = 5 * 60 * 1000;

const MIME_EXTENSION_MAP: Record<string, string> = {
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
  "application/pdf": "pdf",
  "application/json": "json",
  "application/gzip": "gz",
  "application/x-gzip": "gz",
  "application/x-tar": "tar",
  "application/x-rar-compressed": "rar",
  "application/vnd.rar": "rar",
  "application/x-7z-compressed": "7z",
  "application/octet-stream": "bin",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "text/plain": "txt",
  "text/csv": "csv",
  "text/html": "html",
  "text/markdown": "md",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "video/mp4": "mp4",
  "font/woff": "woff",
  "font/woff2": "woff2",
  "font/ttf": "ttf",
  "font/otf": "otf",
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const calculateOrderAmounts = (
  totalAmount: number
): { platformFee: number; sellerEarning: number } => {
  if (!Number.isInteger(totalAmount) || totalAmount < 0) {
    throw badRequest("Order amount must be a non-negative integer in minor units");
  }
  // Exact integer rounding for 10% platform commission (half-up).
  const platformFee = Math.floor((totalAmount + 5) / 10);
  const sellerEarning = totalAmount - platformFee;
  return { platformFee, sellerEarning };
};

export const extensionForFileType = (fileType: string): string => {
  const normalized = fileType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!normalized) return "file";
  if (MIME_EXTENSION_MAP[normalized]) return MIME_EXTENSION_MAP[normalized];

  if (normalized.includes("/")) {
    const subtype = normalized.split("/")[1] ?? "";
    const cleaned = subtype
      .replace(/^x-/, "")
      .split("+")[0]
      ?.replace(/[^a-z0-9]/g, "");
    if (cleaned) return cleaned;
  }

  const cleaned = normalized.replace(/^\.+/, "").replace(/[^a-z0-9]/g, "");
  return cleaned || "file";
};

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
  delete plain.stripePaymentIntentId;
  delete plain.stripeChargeId;
  return plain;
};

const toAdminOrder = (order: unknown) => {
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
    paymentStatus: { $in: ["paid", "partially_refunded"] },
  })
    .select("_id")
    .lean();
  if (alreadyPurchased) {
    throw conflict("You already purchased this product", "ALREADY_PURCHASED");
  }

  const { platformFee, sellerEarning } = calculateOrderAmounts(amount);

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
    platformFee,
    sellerEarning,
    refundedAmount: 0,
    currency: env.STRIPE_CURRENCY,
    paymentStatus: "pending",
    orderStatus: "pending",
  });

  let stripeSession: Stripe.Checkout.Session | null = null;
  try {
    stripeSession = await createStripeCheckoutSession({
      orderId: order._id!.toString(),
      orderNumber: order.orderNumber,
      productId,
      productName: product.name,
      amount,
      currency: env.STRIPE_CURRENCY,
      successUrl: appendSessionId(env.STRIPE_SUCCESS_URL),
      cancelUrl: appendSessionId(env.STRIPE_CANCEL_URL),
      idempotencyKey: `checkout:${order._id!.toString()}`,
    });
  } catch (error) {
    await Order.deleteOne({ _id: order._id });
    throw error;
  }

  const paymentIntentId = paymentIntentIdFrom(stripeSession.payment_intent);
  order.stripeCheckoutSessionId = stripeSession.id;
  order.stripePaymentIntentId = paymentIntentId;

  try {
    await order.save();
  } catch (error) {
    // A live Stripe Checkout Session already exists; never delete the order so
    // webhook settlement can still match it by metadata/client_reference_id.
    try {
      await Order.updateOne(
        { _id: order._id },
        {
          $set: {
            stripeCheckoutSessionId: stripeSession.id,
            ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
          },
        }
      );
    } catch {
      console.error(
        `[orders] Failed to persist Stripe session ${stripeSession.id} for order ${order._id!.toString()}`
      );
      throw error;
    }
  }

  return {
    order: toSafeOrder(order),
    checkoutUrl: stripeSession.url,
    sessionId: stripeSession.id,
  };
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
    .select(
      "orderNumber paymentStatus orderStatus totalAmount refundedAmount currency paidAt failedAt partialRefundedAt refundedAt updatedAt"
    )
    .lean();
  if (!order) throw notFound("Order not found");
  return toPlain(order);
};

const getMyOrderBySessionId = async (userId: string, sessionId: string) => {
  let order = await Order.findOne({
    stripeCheckoutSessionId: sessionId,
    buyerId: userId,
  })
    .select(
      "orderNumber items subtotal totalAmount platformFee sellerEarning refundedAmount currency paymentStatus orderStatus stripeCheckoutSessionId paidAt failedAt partialRefundedAt refundedAt failureReason createdAt updatedAt"
    )
    .lean();
  if (!order) throw notFound("Order not found");

  if (order.paymentStatus === "pending") {
    try {
      const checkoutSession = await retrieveStripeCheckoutSession(sessionId);
      if (checkoutSession.payment_status === "paid") {
        verifyCheckoutMatchesOrder(checkoutSession, order);
        await markOrderPaid(
          order._id!.toString(),
          paymentIntentIdFrom(checkoutSession.payment_intent),
          null
        );
        order = await Order.findById(order._id)
          .select(
            "orderNumber items subtotal totalAmount platformFee sellerEarning refundedAmount currency paymentStatus orderStatus stripeCheckoutSessionId paidAt failedAt partialRefundedAt refundedAt failureReason createdAt updatedAt"
          )
          .lean();
      }
    } catch (error) {
      // Keep the order lookup available if Stripe is temporarily unavailable;
      // the webhook or a later refresh can still complete reconciliation.
      if (
        error instanceof AppError &&
        (error.code === "UPSTREAM_ERROR" || error.code === "STRIPE_NOT_CONFIGURED")
      ) {
        // Continue returning the stored order status.
      } else {
        throw error;
      }
    }
  }

  if (!order) throw notFound("Order not found");
  return toSafeOrder(order);
};

const buildOrderSearchFilter = (
  base: Record<string, unknown>,
  options: {
    paymentStatus?: string;
    status?: string;
    productId?: string;
    q?: string;
    buyerId?: string;
    sellerId?: string;
  }
) => {
  const filter: Record<string, unknown> = { ...base };
  if (options.paymentStatus) filter.paymentStatus = options.paymentStatus;
  if (options.status) filter.orderStatus = options.status;
  if (options.buyerId) filter.buyerId = options.buyerId;
  if (options.sellerId) filter.sellerId = options.sellerId;
  if (options.productId) filter["items.productId"] = options.productId;
  if (options.q) {
    const pattern = escapeRegex(options.q);
    filter.$or = [
      { orderNumber: { $regex: pattern, $options: "i" } },
      { "items.productName": { $regex: pattern, $options: "i" } },
    ];
  }
  return filter;
};

const listSellerOrders = async (
  sellerId: string,
  options: SellerListOrdersInput
) => {
  const filter = buildOrderSearchFilter({ sellerId }, options);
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

const getSellerEarnings = async (sellerId: string) => {
  // Group by status/total/refund so memory usage stays bounded by distinct
  // amount combinations instead of every individual order, while keeping the
  // exact per-order rounding used for the 10% / 90% split.
  const rows = await Order.aggregate<{
    _id: {
      paymentStatus: string;
      totalAmount: number;
      refundedAmount: number;
    };
    count: number;
    platformFee: number;
    sellerEarning: number;
  }>([
    { $match: { sellerId } },
    {
      $group: {
        _id: {
          paymentStatus: "$paymentStatus",
          totalAmount: { $ifNull: ["$totalAmount", 0] },
          refundedAmount: {
            $min: [
              { $ifNull: ["$totalAmount", 0] },
              { $max: [0, { $ifNull: ["$refundedAmount", 0] }] },
            ],
          },
        },
        count: { $sum: 1 },
        platformFee: { $sum: { $ifNull: ["$platformFee", 0] } },
        sellerEarning: { $sum: { $ifNull: ["$sellerEarning", 0] } },
      },
    },
  ]);

  const summary = {
    currency: env.STRIPE_CURRENCY,
    totalOrders: 0,
    paid: {
      count: 0,
      grossAmount: 0,
      platformFee: 0,
      sellerEarning: 0,
    },
    partiallyRefunded: {
      count: 0,
      grossAmount: 0,
      refundedAmount: 0,
      netGrossAmount: 0,
      netPlatformFee: 0,
      netSellerEarning: 0,
    },
    refunded: {
      count: 0,
      grossAmount: 0,
      refundedAmount: 0,
    },
    pending: {
      count: 0,
      grossAmount: 0,
      platformFee: 0,
      sellerEarning: 0,
    },
    failed: {
      count: 0,
      grossAmount: 0,
    },
    totals: {
      grossPaidAmount: 0,
      totalRefundedAmount: 0,
      netGrossAmount: 0,
      netPlatformFee: 0,
      netSellerEarning: 0,
    },
  };

  for (const row of rows) {
    const count = row.count;
    const totalAmount = row._id.totalAmount ?? 0;
    const platformFee = row.platformFee ?? 0;
    const sellerEarning = row.sellerEarning ?? 0;
    const refundedAmount = row._id.refundedAmount ?? 0;

    summary.totalOrders += count;

    if (row._id.paymentStatus === "paid") {
      summary.paid.count += count;
      summary.paid.grossAmount += totalAmount * count;
      summary.paid.platformFee += platformFee;
      summary.paid.sellerEarning += sellerEarning;
      summary.totals.grossPaidAmount += totalAmount * count;
      summary.totals.netGrossAmount += totalAmount * count;
      summary.totals.netPlatformFee += platformFee;
      summary.totals.netSellerEarning += sellerEarning;
    } else if (row._id.paymentStatus === "partially_refunded") {
      const remaining = Math.max(0, totalAmount - refundedAmount);
      const split = calculateOrderAmounts(remaining);
      summary.partiallyRefunded.count += count;
      summary.partiallyRefunded.grossAmount += totalAmount * count;
      summary.partiallyRefunded.refundedAmount += refundedAmount * count;
      summary.partiallyRefunded.netGrossAmount += remaining * count;
      summary.partiallyRefunded.netPlatformFee += split.platformFee * count;
      summary.partiallyRefunded.netSellerEarning += split.sellerEarning * count;
      summary.totals.grossPaidAmount += totalAmount * count;
      summary.totals.totalRefundedAmount += refundedAmount * count;
      summary.totals.netGrossAmount += remaining * count;
      summary.totals.netPlatformFee += split.platformFee * count;
      summary.totals.netSellerEarning += split.sellerEarning * count;
    } else if (row._id.paymentStatus === "refunded") {
      summary.refunded.count += count;
      summary.refunded.grossAmount += totalAmount * count;
      summary.refunded.refundedAmount += totalAmount * count;
      summary.totals.grossPaidAmount += totalAmount * count;
      summary.totals.totalRefundedAmount += totalAmount * count;
    } else if (row._id.paymentStatus === "pending") {
      summary.pending.count += count;
      summary.pending.grossAmount += totalAmount * count;
      summary.pending.platformFee += platformFee;
      summary.pending.sellerEarning += sellerEarning;
    } else if (row._id.paymentStatus === "failed") {
      summary.failed.count += count;
      summary.failed.grossAmount += totalAmount * count;
    }
  }

  return summary;
};

const getSellerOrder = async (sellerId: string, orderId: string) => {
  const order = await Order.findOne({ _id: orderId, sellerId }).lean();
  if (!order) throw notFound("Order not found");
  return toSafeOrder(order);
};

const listAdminOrders = async (options: AdminListOrdersInput) => {
  const filter = buildOrderSearchFilter({}, options);
  const skip = (options.page - 1) * options.limit;
  const sort: Record<string, 1 | -1> =
    options.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
  const [items, total] = await Promise.all([
    Order.find(filter).sort(sort).skip(skip).limit(options.limit).lean(),
    Order.countDocuments(filter),
  ]);

  return {
    items: items.map(toAdminOrder),
    meta: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.ceil(total / options.limit),
    },
  };
};

const getAdminOrderById = async (orderId: string) => {
  const order = await Order.findById(orderId).lean();
  if (!order) throw notFound("Order not found");
  return toAdminOrder(order);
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

  // Only pending/failed orders may transition to paid. Refunded or partially
  // refunded orders must never revert to paid or increment totalSales again.
  const query = Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $in: ["pending", "failed"] } },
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

const applyRefundToOrder = async (
  order: {
    _id?: mongoose.Types.ObjectId;
    totalAmount: number;
    currency: string;
    paymentStatus: string;
    refundedAmount?: number;
  },
  charge: Stripe.Charge,
  session: ClientSession | null
) => {
  const orderId = order._id!.toString();
  if (
    typeof charge.currency === "string" &&
    charge.currency.toLowerCase() !== order.currency.toLowerCase()
  ) {
    throw new AppError(
      "Stripe refund currency does not match order currency",
      400,
      "PAYMENT_MISMATCH"
    );
  }

  const chargeId = typeof charge.id === "string" ? charge.id : undefined;
  const rawRefunded =
    typeof charge.amount_refunded === "number" &&
    Number.isInteger(charge.amount_refunded)
      ? Math.max(0, charge.amount_refunded)
      : charge.refunded === true
        ? order.totalAmount
        : 0;
  const clampedRefunded = Math.min(rawRefunded, order.totalAmount);
  const isFullRefund =
    charge.refunded === true || clampedRefunded >= order.totalAmount;

  if (!isFullRefund && clampedRefunded <= 0) {
    return false;
  }

  if (isFullRefund) {
    const query = Order.findOneAndUpdate(
      { _id: orderId, paymentStatus: { $in: ["paid", "partially_refunded"] } },
      {
        $set: {
          paymentStatus: "refunded",
          orderStatus: "refunded",
          refundedAmount: order.totalAmount,
          refundedAt: new Date(),
          ...(chargeId ? { stripeChargeId: chargeId } : {}),
        },
      },
      { returnDocument: "after" }
    );
    if (session) query.session(session);
    const refundedOrder = await query.lean();
    if (!refundedOrder) return false;

    const productId = refundedOrder.items[0]?.productId;
    if (productId) {
      await Product.updateOne(
        { _id: productId, totalSales: { $gt: 0 } },
        { $inc: { totalSales: -1 } },
        session ? { session } : {}
      );
    }
    return true;
  }

  const query = Order.findOneAndUpdate(
    {
      _id: orderId,
      paymentStatus: { $in: ["paid", "partially_refunded"] },
      refundedAmount: { $lt: clampedRefunded },
    },
    {
      $set: {
        paymentStatus: "partially_refunded",
        refundedAmount: clampedRefunded,
        partialRefundedAt: new Date(),
        ...(chargeId ? { stripeChargeId: chargeId } : {}),
      },
    },
    { returnDocument: "after" }
  );
  if (session) query.session(session);
  return Boolean(await query.lean());
};

const verifyCheckoutMatchesOrder = (
  checkoutSession: Stripe.Checkout.Session,
  order: {
    _id?: mongoose.Types.ObjectId;
    buyerId: string;
    totalAmount: number;
    currency: string;
  }
) => {
  const orderId = order._id!.toString();
  if (
    checkoutSession.client_reference_id &&
    checkoutSession.client_reference_id !== orderId
  ) {
    throw new AppError(
      "Stripe checkout session reference does not match order",
      400,
      "PAYMENT_MISMATCH"
    );
  }

  const metadata = checkoutSession.metadata ?? {};
  if (metadata.orderId && metadata.orderId !== orderId) {
    throw new AppError(
      "Stripe checkout session order metadata does not match order",
      400,
      "PAYMENT_MISMATCH"
    );
  }
  if (metadata.buyerId && metadata.buyerId !== order.buyerId) {
    // Legacy/stale checkout sessions may carry an old buyerId in metadata.
    // The order is already bound to this session by client_reference_id,
    // metadata.orderId, amount, currency, and the unique session ID on the order.
    console.warn(
      `[stripe] Checkout session ${checkoutSession.id} has stale buyer metadata; ` +
        `using order ${orderId} from verified session reference`
    );
  }
  if (
    typeof checkoutSession.amount_total !== "number" ||
    checkoutSession.amount_total !== order.totalAmount
  ) {
    throw new AppError(
      "Stripe checkout session amount does not match order total",
      400,
      "PAYMENT_MISMATCH"
    );
  }
  if (
    typeof checkoutSession.currency !== "string" ||
    checkoutSession.currency.toLowerCase() !== order.currency.toLowerCase()
  ) {
    throw new AppError(
      "Stripe checkout session currency does not match order currency",
      400,
      "PAYMENT_MISMATCH"
    );
  }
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

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const checkoutSession = event.data.object as Stripe.Checkout.Session;
    if (
      event.type === "checkout.session.completed" &&
      checkoutSession.payment_status !== "paid"
    ) {
      return;
    }

    const order = await findOrderForStripe(identifiers, session);
    if (!order) return;

    verifyCheckoutMatchesOrder(checkoutSession, order);

    await markOrderPaid(
      order._id!.toString(),
      paymentIntentIdFrom(checkoutSession.payment_intent),
      session
    );
    return;
  }

  if (event.type === "checkout.session.async_payment_failed") {
    const order = await findOrderForStripe(identifiers, session);
    if (order) {
      await markOrderFailed(
        order._id!.toString(),
        "Asynchronous payment failed",
        session
      );
    }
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
    const charge = event.data.object as Stripe.Charge;
    const order = await findOrderForStripe(identifiers, session);
    if (order) await applyRefundToOrder(order, charge, session);
  }
};

const claimWebhookEvent = async (
  event: Stripe.Event
): Promise<{ duplicate: boolean; inProgress?: boolean }> => {
  const leaseCutoff = new Date(Date.now() - WEBHOOK_PROCESSING_LEASE_MS);

  // Reclaim only previously failed events or stale processing leases.
  const reclaimed = await StripeWebhookEvent.findOneAndUpdate(
    {
      eventId: event.id,
      $or: [
        { status: "failed" },
        { status: "processing", updatedAt: { $lt: leaseCutoff } },
      ],
    },
    {
      $set: { status: "processing" },
      $inc: { attempts: 1 },
    },
    { returnDocument: "after" }
  ).lean();

  if (reclaimed) {
    return { duplicate: false };
  }

  try {
    await StripeWebhookEvent.create({
      eventId: event.id,
      type: event.type,
      status: "processing",
      attempts: 1,
      stripeCreatedAt: new Date(event.created * 1000),
    });
    return { duplicate: false };
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const existing = await StripeWebhookEvent.findOne({ eventId: event.id })
      .select("status")
      .lean();
    return {
      duplicate: true,
      inProgress: existing?.status === "processing",
    };
  }
};

const processStripeEvent = async (event: Stripe.Event) => {
  const claim = await claimWebhookEvent(event);
  if (claim.duplicate) {
    return {
      received: true,
      duplicate: true,
      ...(claim.inProgress ? { inProgress: true } : {}),
      eventId: event.id,
      type: event.type,
    };
  }

  try {
    await withTransaction((session) => applyStripeEvent(event, session));
    await StripeWebhookEvent.updateOne(
      { eventId: event.id, status: { $ne: "processed" } },
      { $set: { status: "processed", processedAt: new Date() }, $unset: { lastError: "" } }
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

const downloadSigningSecret = (): string =>
  env.DOWNLOAD_TOKEN_SECRET || env.BETTER_AUTH_SECRET;

const hmacToken = (
  orderId: string,
  buyerId: string,
  productId: string,
  expires: number
): string =>
  crypto
    .createHmac("sha256", downloadSigningSecret())
    .update(`${orderId}:${buyerId}:${productId}:${expires}`)
    .digest("hex");

const getDownloadGrant = async (userId: string, orderId: string) => {
  const order = await Order.findOne({
    _id: orderId,
    buyerId: userId,
    paymentStatus: { $in: ["paid", "partially_refunded"] },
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
  const token = hmacToken(orderId, userId, item.productId.toString(), expires);
  const extension = extensionForFileType(product.fileType);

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
  buyerId: string,
  productId: string,
  expires: string,
  token: string
) => {
  const expiresAt = Number(expires);
  if (!Number.isInteger(expiresAt) || expiresAt * 1000 <= Date.now()) {
    throw new AppError("Download link has expired", 403, "DOWNLOAD_EXPIRED");
  }

  const expected = hmacToken(orderId, buyerId, productId, expiresAt);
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
    paymentStatus: { $in: ["paid", "partially_refunded"] },
  }).lean();
  if (!order) throw notFound("Purchased order not found");

  const item = order.items[0];
  if (!item) throw notFound("Purchased product not found");

  const expiresAt = assertDownloadToken(
    orderId,
    userId,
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
  getMyOrderBySessionId,
  listSellerOrders,
  getSellerEarnings,
  getSellerOrder,
  listAdminOrders,
  getAdminOrderById,
  handleStripeWebhook,
  getDownloadGrant,
  getDownloadFile,
};
