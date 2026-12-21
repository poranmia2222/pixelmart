import type { Request, Response } from "express";

import { badRequest } from "../../lib/errors/AppError.js";
import { orderService } from "./order.service.js";
import type {
  CreateCheckoutInput,
  ListOrdersInput,
} from "./order.validation.js";

const listOptions = (req: Request): ListOrdersInput => {
  const validated = (req.validatedQuery ?? {}) as Partial<ListOrdersInput>;
  return {
    page: validated.page ?? 1,
    limit: validated.limit ?? 20,
    paymentStatus: validated.paymentStatus,
    status: validated.status,
    sort: validated.sort ?? "newest",
  };
};

const createCheckout = async (req: Request, res: Response) => {
  const result = await orderService.createCheckout(
    req.authUser!.id,
    (req.body as CreateCheckoutInput).productId
  );
  res.status(201).json({
    success: true,
    message: "Checkout session created",
    data: result,
  });
};

const listMyOrders = async (req: Request, res: Response) => {
  const result = await orderService.listMyOrders(req.authUser!.id, listOptions(req));
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
};

const getOrderById = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const order = await orderService.getMyOrder(req.authUser!.id, id);
  res.status(200).json({ success: true, data: order });
};

const getPaymentStatus = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const status = await orderService.getMyPaymentStatus(req.authUser!.id, id);
  res.status(200).json({ success: true, data: status });
};

const stripeWebhook = async (req: Request, res: Response) => {
  const signature = req.header("stripe-signature");
  if (!signature) {
    throw badRequest("Missing Stripe signature header");
  }
  if (!Buffer.isBuffer(req.body)) {
    throw badRequest("Webhook body must be raw");
  }

  const result = await orderService.handleStripeWebhook(req.body, signature);
  res.status(200).json({ success: true, data: result });
};

const getDownload = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const grant = await orderService.getDownloadGrant(req.authUser!.id, id);
  res.status(200).json({ success: true, data: grant });
};

const downloadFile = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const validated = (req.validatedQuery ?? {}) as { token?: string; expires?: number };
  const token = validated.token ?? (req.query.token as string | undefined) ?? "";
  const expires = String(validated.expires ?? req.query.expires ?? "");

  const result = await orderService.getDownloadFile(
    req.authUser!.id,
    id,
    token,
    expires
  );
  res.status(200).json({ success: true, data: result });
};

export const OrdersController = {
  createCheckout,
  listMyOrders,
  getOrderById,
  getPaymentStatus,
  stripeWebhook,
  getDownload,
  downloadFile,
};
