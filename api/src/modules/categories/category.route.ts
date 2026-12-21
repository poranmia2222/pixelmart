import { Router } from "express";

import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import requireRole from "../../middlewares/requireRole.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { CategoriesController } from "./category.controller.js";
import {
  categoryIdParamSchema,
  createCategorySchema,
  listCategoriesQuerySchema,
  updateCategorySchema,
} from "./category.validation.js";

const router = Router();

router.get(
  "/",
  validateRequest(listCategoriesQuerySchema),
  CategoriesController.listCategories
);

router.get(
  "/:id",
  validateRequest(categoryIdParamSchema),
  CategoriesController.getCategoryById
);

router.post(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(createCategorySchema),
  CategoriesController.createCategory
);

router.patch(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(updateCategorySchema),
  CategoriesController.updateCategory
);

router.delete(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(categoryIdParamSchema),
  CategoriesController.deactivateCategory
);

export const CategoryRoutes = router;
