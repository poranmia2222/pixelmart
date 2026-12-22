import type { Request, Response } from "express";

import { reviewService } from "./review.service.js";
import type {
  CreateReviewInput,
  ListAdminReviewsInput,
  ListMyReviewsInput,
  ListProductReviewsInput,
  ListSellerReviewsInput,
  UpdateReviewInput,
} from "./review.validation.js";

type Viewer = { userId: string; role: string; name?: string };

const viewerFrom = (req: Request): Viewer | null =>
  req.authUser
    ? {
        userId: req.authUser.id,
        role: req.authUser.role,
        name: req.authUser.name,
      }
    : null;

const productListOptions = (req: Request): ListProductReviewsInput => {
  const validated = (req.validatedQuery ?? {}) as Partial<ListProductReviewsInput>;
  return {
    page: validated.page ?? 1,
    limit: validated.limit ?? 10,
    sort: validated.sort ?? "newest",
  };
};

const myListOptions = (req: Request): ListMyReviewsInput => {
  const validated = (req.validatedQuery ?? {}) as Partial<ListMyReviewsInput>;
  return {
    page: validated.page ?? 1,
    limit: validated.limit ?? 20,
    productId: validated.productId,
    sort: validated.sort ?? "newest",
  };
};

const sellerListOptions = (req: Request): ListSellerReviewsInput => {
  const validated = (req.validatedQuery ?? {}) as Partial<ListSellerReviewsInput>;
  return {
    page: validated.page ?? 1,
    limit: validated.limit ?? 20,
    productId: validated.productId,
    rating: validated.rating,
    sort: validated.sort ?? "newest",
  };
};

const adminListOptions = (req: Request): ListAdminReviewsInput => {
  const validated = (req.validatedQuery ?? {}) as Partial<ListAdminReviewsInput>;
  return {
    page: validated.page ?? 1,
    limit: validated.limit ?? 20,
    q: validated.q,
    productId: validated.productId,
    buyerId: validated.buyerId,
    rating: validated.rating,
    moderationStatus: validated.moderationStatus,
    sort: validated.sort ?? "newest",
  };
};

const getProductReviewSummary = async (req: Request, res: Response) => {
  const { productId } = req.params as { productId: string };
  const summary = await reviewService.getProductReviewSummary(productId);
  res.status(200).json({ success: true, data: summary });
};

const listProductReviews = async (req: Request, res: Response) => {
  const { productId } = req.params as { productId: string };
  const result = await reviewService.listProductReviews(
    productId,
    productListOptions(req),
    viewerFrom(req)
  );
  res.status(200).json({
    success: true,
    data: result.items,
    meta: result.meta,
    summary: result.summary,
  });
};

const listMyReviews = async (req: Request, res: Response) => {
  const result = await reviewService.listMyReviews(
    req.authUser!.id,
    myListOptions(req)
  );
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
};

const createReview = async (req: Request, res: Response) => {
  const result = await reviewService.createReview(viewerFrom(req)!, req.body as CreateReviewInput);
  res.status(201).json({
    success: true,
    message: "Review submitted",
    data: result.review,
    summary: result.stats,
  });
};

const updateReview = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await reviewService.updateReview(
    req.authUser!.id,
    id,
    req.body as UpdateReviewInput
  );
  res.status(200).json({
    success: true,
    message: "Review updated",
    data: result.review,
    summary: result.stats,
  });
};

const deleteOwnReview = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await reviewService.deleteOwnReview(req.authUser!.id, id);
  res.status(200).json({ success: true, message: "Review deleted", summary: result.stats });
};

const listSellerReviews = async (req: Request, res: Response) => {
  const result = await reviewService.listSellerReviews(
    req.authUser!.id,
    sellerListOptions(req)
  );
  res.status(200).json({
    success: true,
    data: result.items,
    meta: result.meta,
    products: result.products,
  });
};

const listAdminReviews = async (req: Request, res: Response) => {
  const result = await reviewService.listAdminReviews(
    adminListOptions(req),
    viewerFrom(req)!
  );
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
};

const getAdminReviewById = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await reviewService.getAdminReviewById(id, viewerFrom(req)!);
  res.status(200).json({ success: true, data: result });
};

const hideReview = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const { reason } = req.body as { reason: string };
  const result = await reviewService.hideReview(
    req.authUser!.id,
    id,
    reason,
    viewerFrom(req)!
  );
  res.status(200).json({
    success: true,
    message: "Review hidden",
    data: result.review,
    summary: result.stats,
  });
};

const restoreReview = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await reviewService.restoreReview(id, viewerFrom(req)!);
  res.status(200).json({
    success: true,
    message: "Review restored",
    data: result.review,
    summary: result.stats,
  });
};

const adminDeleteReview = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = await reviewService.adminDeleteReview(id);
  res.status(200).json({
    success: true,
    message: "Review permanently removed",
    summary: result.stats,
  });
};

export const ReviewsController = {
  getProductReviewSummary,
  listProductReviews,
  listMyReviews,
  createReview,
  updateReview,
  deleteOwnReview,
  listSellerReviews,
  listAdminReviews,
  getAdminReviewById,
  hideReview,
  restoreReview,
  adminDeleteReview,
};
