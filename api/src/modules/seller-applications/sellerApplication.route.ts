import { Router } from "express";

import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import requireRole from "../../middlewares/requireRole.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { SellerApplicationsController } from "./sellerApplication.controller.js";
import {
  createSellerApplicationSchema,
  listSellerApplicationsQuerySchema,
  rejectSellerApplicationSchema,
  sellerApplicationIdParamSchema,
} from "./sellerApplication.validation.js";

const router = Router();

router.post(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("buyer"),
  validateRequest(createSellerApplicationSchema),
  SellerApplicationsController.createSellerApplication
);

router.get(
  "/me",
  requireAuth,
  requireNotBlocked,
  requireRole("buyer", "seller", "admin"),
  SellerApplicationsController.getMyApplication
);

router.get(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(listSellerApplicationsQuerySchema),
  SellerApplicationsController.listSellerApplications
);

router.get(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(sellerApplicationIdParamSchema),
  SellerApplicationsController.getSellerApplicationById
);

router.patch(
  "/:id/approve",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(sellerApplicationIdParamSchema),
  SellerApplicationsController.approveSellerApplication
);

router.patch(
  "/:id/reject",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(rejectSellerApplicationSchema),
  SellerApplicationsController.rejectSellerApplication
);

export const SellerApplicationRoutes = router;
