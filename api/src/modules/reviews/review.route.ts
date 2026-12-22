import { Router } from "express";

import optionalAuth from "../../middlewares/optionalAuth.js";
import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import requireRole from "../../middlewares/requireRole.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { ReviewsController } from "./review.controller.js";
import {
  adminReviewIdParamSchema,
  createReviewSchema,
  hideReviewSchema,
  listAdminReviewsQuerySchema,
  listMyReviewsQuerySchema,
  listProductReviewsQuerySchema,
  listSellerReviewsQuerySchema,
  productIdParamSchema,
  reviewIdParamSchema,
  updateReviewSchema,
} from "./review.validation.js";

const router = Router();

// Public product rating data.
router.get(
  "/product/:productId/summary",
  validateRequest(productIdParamSchema),
  ReviewsController.getProductReviewSummary
);

router.get(
  "/product/:productId",
  optionalAuth,
  validateRequest(listProductReviewsQuerySchema),
  ReviewsController.listProductReviews
);

// Buyer-owned review management.
router.post(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("buyer"),
  validateRequest(createReviewSchema),
  ReviewsController.createReview
);

router.get(
  "/me",
  requireAuth,
  requireNotBlocked,
  validateRequest(listMyReviewsQuerySchema),
  ReviewsController.listMyReviews
);

router.patch(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("buyer"),
  validateRequest(updateReviewSchema),
  ReviewsController.updateReview
);

router.delete(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("buyer"),
  validateRequest(reviewIdParamSchema),
  ReviewsController.deleteOwnReview
);

export const ReviewRoutes = router;

const sellerRouter = Router();

// Read-only for sellers: no review creation, editing, or deletion routes.
sellerRouter.get(
  "/reviews",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(listSellerReviewsQuerySchema),
  ReviewsController.listSellerReviews
);

export const SellerReviewRoutes = sellerRouter;

const adminRouter = Router();

adminRouter.get(
  "/reviews",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(listAdminReviewsQuerySchema),
  ReviewsController.listAdminReviews
);

adminRouter.get(
  "/reviews/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(adminReviewIdParamSchema),
  ReviewsController.getAdminReviewById
);

adminRouter.patch(
  "/reviews/:id/hide",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(hideReviewSchema),
  ReviewsController.hideReview
);

adminRouter.patch(
  "/reviews/:id/restore",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(adminReviewIdParamSchema),
  ReviewsController.restoreReview
);

adminRouter.delete(
  "/reviews/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(adminReviewIdParamSchema),
  ReviewsController.adminDeleteReview
);

export const AdminReviewRoutes = adminRouter;
