import type { Types } from "mongoose";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "partially_refunded"
  | "failed"
  | "refunded";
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
  platformFee: number;
  sellerEarning: number;
  refundedAmount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  stripeCheckoutSessionId?: string;
  stripePaymentIntentId?: string;
  stripeChargeId?: string;
  paidAt?: Date;
  failedAt?: Date;
  partialRefundedAt?: Date;
  refundedAt?: Date;
  failureReason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
