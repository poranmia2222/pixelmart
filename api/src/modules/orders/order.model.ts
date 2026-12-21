import mongoose, { Schema } from "mongoose";

import type { IOrder, IOrderItem } from "./order.interface.js";

const orderItemSchema = new Schema<IOrderItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    productSlug: {
      type: String,
      required: true,
      trim: true,
    },
    thumbnail: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Item price must be an integer in minor units",
      },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 1,
      default: 1,
      validate: {
        validator: Number.isInteger,
        message: "Item quantity must be an integer",
      },
    },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    buyerId: {
      type: String,
      required: true,
      index: true,
    },
    sellerId: {
      type: String,
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) => items.length === 1,
        message: "An order must contain exactly one product",
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Subtotal must be an integer in minor units",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Total amount must be an integer in minor units",
      },
    },
    platformFee: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Platform fee must be an integer in minor units",
      },
    },
    sellerEarning: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Seller earning must be an integer in minor units",
      },
    },
    refundedAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Refunded amount must be an integer in minor units",
      },
    },
    currency: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      default: "usd",
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: ["pending", "paid", "partially_refunded", "failed", "refunded"],
      default: "pending",
    },
    orderStatus: {
      type: String,
      required: true,
      enum: ["pending", "completed", "cancelled", "refunded"],
      default: "pending",
    },
    stripeCheckoutSessionId: {
      type: String,
      trim: true,
    },
    stripePaymentIntentId: {
      type: String,
      trim: true,
    },
    stripeChargeId: {
      type: String,
      trim: true,
    },
    paidAt: {
      type: Date,
    },
    failedAt: {
      type: Date,
    },
    partialRefundedAt: {
      type: Date,
    },
    refundedAt: {
      type: Date,
    },
    failureReason: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "orders",
  }
);

orderSchema.index({ buyerId: 1, createdAt: -1 });
orderSchema.index({ sellerId: 1, createdAt: -1 });
orderSchema.index({ sellerId: 1, paymentStatus: 1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ "items.productId": 1, buyerId: 1, paymentStatus: 1 });
orderSchema.index({ stripeCheckoutSessionId: 1 }, { unique: true, sparse: true });
orderSchema.index({ stripePaymentIntentId: 1 }, { unique: true, sparse: true });

export const Order =
  (mongoose.models.Order as mongoose.Model<IOrder>) ||
  mongoose.model<IOrder>("Order", orderSchema);
