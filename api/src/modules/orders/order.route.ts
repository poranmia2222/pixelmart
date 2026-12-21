import { Router } from "express";

import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { OrdersController } from "./order.controller.js";
import {
  createCheckoutSchema,
  downloadFileQuerySchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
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
