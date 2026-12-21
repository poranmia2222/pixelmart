import type { Types } from "mongoose";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderStatus = "pending" | "completed" | "cancelled" | "refunded";

export interface IOrderItem {
  productId: Types.ObjectId;
  productName: string;
  productSlug: string;
  thumbnail?: string;
  price: number;
  quantity: number;
}

export interface IOrder {
  _id?: Types.ObjectId;
  orderNumber: string;
  buyerId: string;
  sellerId: string;
  items: IOrderItem[];
  subtotal: number;
  totalAmount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  stripeCheckoutSessionId?: string;
  stripePaymentIntentId?: string;
  paidAt?: Date;
  failedAt?: Date;
  refundedAt?: Date;
  failureReason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
