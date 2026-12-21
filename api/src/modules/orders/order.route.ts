import { Router } from "express";

import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import requireRole from "../../middlewares/requireRole.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { OrdersController } from "./order.controller.js";
import {
  adminListOrdersQuerySchema,
  createCheckoutSchema,
  downloadFileQuerySchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  sellerListOrdersQuerySchema,
  sessionIdParamSchema,
} from "./order.validation.js";

const router = Router();

// No user session: authenticity is proven by the Stripe signature.
router.post("/webhook/stripe", OrdersController.stripeWebhook);

router.post(
  "/checkout",
  requireAuth,
  requireNotBlocked,
  validateRequest(createCheckoutSchema),
  OrdersController.createCheckout
);

router.get(
  "/me",
  requireAuth,
  requireNotBlocked,
  validateRequest(listOrdersQuerySchema),
  OrdersController.listMyOrders
);

router.get(
  "/session/:sessionId",
  requireAuth,
  requireNotBlocked,
  validateRequest(sessionIdParamSchema),
  OrdersController.getOrderBySessionId
);

router.get(
  "/:id/download/file",
  requireAuth,
  requireNotBlocked,
  validateRequest(orderIdParamSchema),
  validateRequest(downloadFileQuerySchema),
  OrdersController.downloadFile
);

router.get(
  "/:id/download",
  requireAuth,
  requireNotBlocked,
  validateRequest(orderIdParamSchema),
  OrdersController.getDownload
);

router.get(
  "/:id/status",
  requireAuth,
  requireNotBlocked,
  validateRequest(orderIdParamSchema),
  OrdersController.getPaymentStatus
);

router.get(
  "/:id",
  requireAuth,
  requireNotBlocked,
  validateRequest(orderIdParamSchema),
  OrdersController.getOrderById
);

export const OrderRoutes = router;

const sellerRouter = Router();

sellerRouter.get(
  "/orders",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(sellerListOrdersQuerySchema),
  OrdersController.listSellerOrders
);

sellerRouter.get(
  "/earnings",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  OrdersController.getSellerEarnings
);

sellerRouter.get(
  "/orders/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  validateRequest(orderIdParamSchema),
  OrdersController.getSellerOrderById
);

export const SellerOrderRoutes = sellerRouter;

const adminRouter = Router();

adminRouter.get(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(adminListOrdersQuerySchema),
  OrdersController.listAdminOrders
);

adminRouter.get(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(orderIdParamSchema),
  OrdersController.getAdminOrderById
);

export const AdminOrderRoutes = adminRouter;
