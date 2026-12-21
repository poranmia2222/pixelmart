import { Router } from "express";

import optionalAuth from "../../middlewares/optionalAuth.js";
import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import requireRole from "../../middlewares/requireRole.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { ProductsController } from "./product.controller.js";
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  productSlugParamSchema,
  rejectProductSchema,
  updateProductSchema,
} from "./product.validation.js";

const router = Router();

router.get("/", validateRequest(listProductsQuerySchema), ProductsController.listPublicProducts);

router.get(
  "/slug/:slug",
  validateRequest(productSlugParamSchema),
  ProductsController.getProductBySlug
);

router.get(
  "/:id",
  optionalAuth,
  validateRequest(productIdParamSchema),
  ProductsController.getProductById
);

router.post(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(createProductSchema),
  ProductsController.createProduct
);

router.patch(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(updateProductSchema),
  ProductsController.updateProduct
);

router.patch(
  "/:id/submit",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(productIdParamSchema),
  ProductsController.submitProduct
);

router.patch(
  "/:id/archive",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(productIdParamSchema),
  ProductsController.archiveOwnProduct
);

router.delete(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(productIdParamSchema),
  ProductsController.archiveOwnProduct
);

export const ProductRoutes = router;

const sellerRouter = Router();

sellerRouter.get(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(listProductsQuerySchema),
  ProductsController.listSellerProducts
);

sellerRouter.get(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(productIdParamSchema),
  ProductsController.getProductById
);

export const SellerProductRoutes = sellerRouter;

const adminRouter = Router();

adminRouter.get(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(listProductsQuerySchema),
  ProductsController.listAdminProducts
);

adminRouter.get(
  "/pending",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(listProductsQuerySchema),
  ProductsController.listPendingProducts
);

adminRouter.get(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(productIdParamSchema),
  ProductsController.getAdminProductById
);

adminRouter.patch(
  "/:id/approve",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(productIdParamSchema),
  ProductsController.approveProduct
);

adminRouter.patch(
  "/:id/reject",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(rejectProductSchema),
  ProductsController.rejectProduct
);

adminRouter.patch(
  "/:id/archive",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(productIdParamSchema),
  ProductsController.adminArchiveProduct
);

export const AdminProductRoutes = adminRouter;
