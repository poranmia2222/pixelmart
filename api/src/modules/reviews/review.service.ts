import mongoose, { type ClientSession } from "mongoose";

import {
  conflict,
  forbidden,
  notFound,
} from "../../lib/errors/AppError.js";
import { Order } from "../orders/order.model.js";
import { Product } from "../products/product.model.js";
import type { IReview } from "./review.interface.js";
import { Review } from "./review.model.js";
import type {
  CreateReviewInput,
  ListAdminReviewsInput,
  ListMyReviewsInput,
  ListProductReviewsInput,
  ListSellerReviewsInput,
  UpdateReviewInput,
} from "./review.validation.js";

type Doc = Record<string, any>;
type Viewer = { userId: string; role: string; name?: string };

export interface RatingSummary {
  averageRating: number;
  totalReviews: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

const EMPTY_DISTRIBUTION: RatingSummary["distribution"] = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
};

const isDuplicateKeyError = (error: unknown): error is { code: number } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === 11000;

const toPlain = (value: unknown): Doc => {
  if (
    typeof value === "object" &&
    value !== null &&
    "toObject" in value &&
    typeof (value as { toObject: unknown }).toObject === "function"
  ) {
    return (value as { toObject: () => Doc }).toObject();
  }
  return { ...(value as Doc) };
};

const withTransaction = async <T>(
  work: (session: ClientSession | null) => Promise<T>
): Promise<T> => {
  const session = await Review.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Transaction numbers are only allowed")) {
      // Standalone local MongoDB does not support multi-document transactions.
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

/** Recomputes rating aggregates from visible reviews so updates/hides/deletes never drift. */
const computeRatingStats = async (
  productId: string,
  session: ClientSession | null = null
): Promise<RatingSummary> => {
  const rows = (await Review.aggregate(
    [
      {
        $match: {
          productId: new mongoose.Types.ObjectId(productId),
          moderationStatus: "visible",
        },
      },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ],
    session ? { session } : undefined
  )) as Array<{ _id: number; count: number }>;

  const distribution = { ...EMPTY_DISTRIBUTION };
  let totalReviews = 0;
  let weightedSum = 0;
  for (const row of rows) {
    const rating = Number(row._id);
    if (rating >= 1 && rating <= 5) {
      distribution[rating as 1 | 2 | 3 | 4 | 5] = Number(row.count);
      totalReviews += Number(row.count);
      weightedSum += rating * Number(row.count);
    }
  }

  return {
    averageRating: totalReviews
      ? Math.round((weightedSum / totalReviews) * 10) / 10
      : 0,
    totalReviews,
    distribution,
  };
};

const syncProductRating = async (
  productId: string,
  session: ClientSession | null = null
): Promise<RatingSummary> => {
  const stats = await computeRatingStats(productId, session);
  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        averageRating: stats.averageRating,
        totalReviews: stats.totalReviews,
      },
    },
    session ? { session } : undefined
  );
  return stats;
};

const sortSpec = (sort: string): Record<string, 1 | -1> => {
  switch (sort) {
    case "oldest":
      return { createdAt: 1 };
    case "highest":
      return { rating: -1, createdAt: -1 };
    case "lowest":
      return { rating: 1, createdAt: -1 };
    default:
      return { createdAt: -1 };
  }
};

const loadProductMap = async (
  productIds: Array<string | mongoose.Types.ObjectId>
): Promise<Map<string, Doc>> => {
  const unique = [...new Set(productIds.map((id) => String(id)))];
  if (!unique.length) return new Map();
  const products = await Product.find({ _id: { $in: unique } })
    .select("name slug sellerId averageRating totalReviews")
    .lean();
  return new Map(products.map((product) => [String(product._id), product]));
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toReviewResponse = (
  review: unknown,
  viewer: Viewer | null,
  products: Map<string, Doc>
) => {
  const plain = toPlain(review);
  const product = products.get(String(plain.productId));
  const isOwner = viewer?.userId === String(plain.buyerId);
  const isAdmin = viewer?.role === "admin";

  return {
    _id: String(plain._id),
    productId: String(plain.productId),
    ...(product
      ? { productName: product.name, productSlug: product.slug }
      : {}),
    ...(isOwner || isAdmin
      ? { buyerId: plain.buyerId, orderId: String(plain.orderId) }
      : {}),
    reviewerName: plain.reviewerName,
    rating: plain.rating,
    comment: plain.comment,
    moderationStatus: plain.moderationStatus,
    ...(isAdmin
      ? {
          moderatedBy: plain.moderatedBy ?? null,
          moderationReason: plain.moderationReason ?? null,
          moderatedAt: plain.moderatedAt ?? null,
        }
      : {}),
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

const paginate = async (
  filter: Doc,
  options: { page: number; limit: number; sort: string },
  viewer: Viewer | null
) => {
  const skip = (options.page - 1) * options.limit;
  const [items, total] = await Promise.all([
    Review.find(filter).sort(sortSpec(options.sort)).skip(skip).limit(options.limit).lean(),
    Review.countDocuments(filter),
  ]);
  const products = await loadProductMap(items.map((item) => item.productId));
  return {
    items: items.map((item) => toReviewResponse(item, viewer, products)),
    meta: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.ceil(total / options.limit),
    },
  };
};

const assertEligiblePurchase = async (
  buyerId: string,
  productId: string,
  session: ClientSession | null
) => {
  const productQuery = Product.findOne({ _id: productId, status: "approved" })
    .select("_id sellerId name slug")
    .lean();
  if (session) productQuery.session(session);
  const product = await productQuery;
  if (!product) throw notFound("Product is not available for review");
  if (String(product.sellerId) === buyerId) {
    throw forbidden("You cannot review your own product", "OWN_PRODUCT");
  }

  // Policy: only a successfully paid order grants review eligibility.
  // Pending, failed, partially refunded, and fully refunded orders are ineligible.
  const orderQuery = Order.findOne({
    buyerId,
    "items.productId": productId,
    paymentStatus: "paid",
  })
    .select("_id")
    .lean();
  if (session) orderQuery.session(session);
  const order = await orderQuery;
  if (!order) {
    throw forbidden(
      "A successfully paid order is required to review this product",
      "REVIEW_NOT_ELIGIBLE"
    );
  }
  return { product, order };
};

const createReview = async (
  viewer: Viewer,
  input: CreateReviewInput
) => {
  try {
    return await withTransaction(async (session) => {
      const { order } = await assertEligiblePurchase(
        viewer.userId,
        input.productId,
        session
      );

      const existingQuery = Review.findOne({
        buyerId: viewer.userId,
        productId: input.productId,
      })
        .select("_id")
        .lean();
      if (session) existingQuery.session(session);
      if (await existingQuery) {
        throw conflict("You have already reviewed this product", "DUPLICATE_REVIEW");
      }

      const [created] = await Review.create(
        [
          {
            productId: input.productId,
            buyerId: viewer.userId,
            orderId: order._id,
            reviewerName: (viewer.name || "Verified buyer").slice(0, 120),
            rating: input.rating,
            comment: input.comment,
            moderationStatus: "visible",
          },
        ],
        session ? { session } : undefined
      );

      const stats = await syncProductRating(input.productId, session);
      const products = await loadProductMap([input.productId]);
      return { review: toReviewResponse(created, viewer, products), stats };
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw conflict("You have already reviewed this product", "DUPLICATE_REVIEW");
    }
    throw error;
  }
};

export const reviewService = {
  getProductReviewSummary: async (productId: string): Promise<RatingSummary> => {
    const product = await Product.findOne({ _id: productId })
      .select("_id")
      .lean();
    if (!product) throw notFound("Product not found");
    return computeRatingStats(productId);
  },

  listProductReviews: async (
    productId: string,
    options: ListProductReviewsInput,
    viewer: Viewer | null
  ) => {
    const product = await Product.findOne({ _id: productId })
      .select("_id")
      .lean();
    if (!product) throw notFound("Product not found");

    const result = await paginate(
      { productId, moderationStatus: "visible" },
      options,
      viewer
    );
    return { ...result, summary: await computeRatingStats(productId) };
  },

  listMyReviews: async (buyerId: string, options: ListMyReviewsInput) => {
    const viewer: Viewer = { userId: buyerId, role: "buyer" };
    return paginate(
      { buyerId, ...(options.productId ? { productId: options.productId } : {}) },
      options,
      viewer
    );
  },

  createReview,

  updateReview: async (
    buyerId: string,
    reviewId: string,
    input: UpdateReviewInput
  ) => {
    return withTransaction(async (session) => {
      const query = Review.findOne({ _id: reviewId });
      if (session) query.session(session);
      const existing = await query.lean();
      if (!existing) throw notFound("Review not found");
      if (String(existing.buyerId) !== buyerId) {
        throw forbidden("You can only modify your own reviews");
      }
      if (existing.moderationStatus === "hidden") {
        throw forbidden(
          "This review is hidden by moderation and cannot be edited",
          "REVIEW_MODERATED"
        );
      }
      await assertEligiblePurchase(
        buyerId,
        String(existing.productId),
        session
      );

      const updateQuery = Review.findOneAndUpdate(
        {
          _id: reviewId,
          buyerId,
          moderationStatus: "visible",
        },
        { $set: input },
        { new: true, session: session ?? undefined }
      ).lean();
      const updated = await updateQuery;
      if (!updated) throw notFound("Review not found");

      const stats = await syncProductRating(String(existing.productId), session);
      const products = await loadProductMap([existing.productId]);
      return {
        review: toReviewResponse(updated, { userId: buyerId, role: "buyer" }, products),
        stats,
      };
    });
  },

  deleteOwnReview: async (buyerId: string, reviewId: string) => {
    return withTransaction(async (session) => {
      const query = Review.findOne({ _id: reviewId });
      if (session) query.session(session);
      const existing = await query.lean();
      if (!existing) throw notFound("Review not found");
      if (String(existing.buyerId) !== buyerId) {
        throw forbidden("You can only delete your own reviews");
      }
      if (existing.moderationStatus === "hidden") {
        throw forbidden(
          "This review is hidden by moderation and cannot be deleted",
          "REVIEW_MODERATED"
        );
      }
      await assertEligiblePurchase(
        buyerId,
        String(existing.productId),
        session
      );

      await Review.deleteOne({ _id: reviewId }, { session: session ?? undefined });
      const stats = await syncProductRating(String(existing.productId), session);
      return { deleted: true, stats };
    });
  },

  listSellerReviews: async (
    sellerId: string,
    options: ListSellerReviewsInput
  ) => {
    const sellerProducts = await Product.find({ sellerId })
      .select("name slug averageRating totalReviews")
      .lean();
    const productMap = new Map(
      sellerProducts.map((product) => [String(product._id), product])
    );
    const productIds = [...productMap.keys()];

    const requestedProductId = options.productId
      ? String(options.productId)
      : undefined;
    if (requestedProductId && !productIds.includes(requestedProductId)) {
      throw notFound("Product not found for this seller");
    }

    const filter: Doc = {
      productId: requestedProductId
        ? requestedProductId
        : { $in: productIds },
      moderationStatus: "visible",
    };
    if (options.rating !== undefined) filter.rating = options.rating;

    const viewer: Viewer = { userId: sellerId, role: "seller" };
    const result = productIds.length
      ? await paginate(filter, options, viewer)
      : {
          items: [],
          meta: { page: options.page, limit: options.limit, total: 0, totalPages: 0 },
        };

    return {
      ...result,
      products: sellerProducts.map((product) => ({
        _id: String(product._id),
        name: product.name,
        slug: product.slug,
        averageRating: product.averageRating ?? 0,
        totalReviews: product.totalReviews ?? 0,
      })),
    };
  },

  listAdminReviews: async (
    options: ListAdminReviewsInput,
    viewer: Viewer
  ) => {
    const filter: Doc = {};
    if (options.productId) filter.productId = options.productId;
    if (options.buyerId) filter.buyerId = options.buyerId;
    if (options.rating !== undefined) filter.rating = options.rating;
    if (options.moderationStatus) filter.moderationStatus = options.moderationStatus;
    if (options.q) {
      const pattern = escapeRegex(options.q);
      filter.$or = [
        { comment: { $regex: pattern, $options: "i" } },
        { reviewerName: { $regex: pattern, $options: "i" } },
        { buyerId: { $regex: pattern, $options: "i" } },
      ];
    }
    return paginate(filter, options, viewer);
  },

  getAdminReviewById: async (reviewId: string, viewer: Viewer) => {
    const review = await Review.findOne({ _id: reviewId }).lean();
    if (!review) throw notFound("Review not found");
    const products = await loadProductMap([review.productId]);
    return toReviewResponse(review, viewer, products);
  },

  hideReview: async (
    adminId: string,
    reviewId: string,
    reason: string,
    viewer: Viewer
  ) => {
    return withTransaction(async (session) => {
      const updated = await Review.findOneAndUpdate(
        { _id: reviewId },
        {
          $set: {
            moderationStatus: "hidden",
            moderatedBy: adminId,
            moderationReason: reason,
            moderatedAt: new Date(),
          },
        },
        { new: true, session: session ?? undefined }
      ).lean();
      if (!updated) throw notFound("Review not found");
      const stats = await syncProductRating(String(updated.productId), session);
      const products = await loadProductMap([updated.productId]);
      return { review: toReviewResponse(updated, viewer, products), stats };
    });
  },

  restoreReview: async (reviewId: string, viewer: Viewer) => {
    return withTransaction(async (session) => {
      const updated = await Review.findOneAndUpdate(
        { _id: reviewId },
        {
          $set: {
            moderationStatus: "visible",
            moderatedBy: null,
            moderationReason: null,
            moderatedAt: null,
          },
        },
        { new: true, session: session ?? undefined }
      ).lean();
      if (!updated) throw notFound("Review not found");
      const stats = await syncProductRating(String(updated.productId), session);
      const products = await loadProductMap([updated.productId]);
      return { review: toReviewResponse(updated, viewer, products), stats };
    });
  },

  adminDeleteReview: async (reviewId: string) => {
    return withTransaction(async (session) => {
      const existing = await Review.findOne({ _id: reviewId })
        .select("productId")
        .lean();
      if (!existing) throw notFound("Review not found");
      await Review.deleteOne({ _id: reviewId }, { session: session ?? undefined });
      const stats = await syncProductRating(String(existing.productId), session);
      return { deleted: true, stats };
    });
  },
};

export type { IReview };
