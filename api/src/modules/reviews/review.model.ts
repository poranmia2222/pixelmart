import mongoose, { Schema } from "mongoose";

import type { IReview } from "./review.interface.js";

const reviewSchema = new Schema<IReview>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    buyerId: {
      type: String,
      required: true,
      trim: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    reviewerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Rating must be an integer between 1 and 5",
      },
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1000,
    },
    moderationStatus: {
      type: String,
      enum: ["visible", "hidden"],
      default: "visible",
      required: true,
    },
    moderatedBy: {
      type: String,
      trim: true,
      default: null,
    },
    moderationReason: {
      type: String,
      trim: true,
      default: null,
    },
    moderatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "reviews",
  }
);

// One review per buyer per product, consistent with the single-purchase model.
reviewSchema.index({ buyerId: 1, productId: 1 }, { unique: true });
reviewSchema.index({ orderId: 1 }, { unique: true });
reviewSchema.index({ productId: 1, moderationStatus: 1, createdAt: -1 });
reviewSchema.index({ buyerId: 1, createdAt: -1 });
reviewSchema.index({ moderationStatus: 1, createdAt: -1 });

export const Review =
  (mongoose.models.Review as mongoose.Model<IReview>) ||
  mongoose.model<IReview>("Review", reviewSchema);
