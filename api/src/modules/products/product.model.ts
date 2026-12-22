import mongoose, { Schema } from "mongoose";

import type { IProduct } from "./product.interface.js";

const productSchema = new Schema<IProduct>(
  {
    sellerId: {
      type: String,
      required: true,
      trim: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    thumbnail: {
      type: String,
      required: true,
      trim: true,
    },
    previewImages: {
      type: [String],
      default: [],
    },
    fileStorageKey: {
      type: String,
      required: true,
      trim: true,
      select: false,
    },
    fileType: {
      type: String,
      required: true,
      trim: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "File size must be an integer number of bytes",
      },
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Price must be an integer in minor units",
      },
    },
    discountPrice: {
      type: Number,
      min: 0,
    },
    tags: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "archived"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    totalSales: {
      type: Number,
      default: 0,
      min: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Total reviews must be an integer",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "products",
  }
);

productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, totalSales: -1 });
productSchema.index({ status: 1, averageRating: -1 });
productSchema.index({ status: 1, price: 1 });
productSchema.index({ categoryId: 1, status: 1 });
productSchema.index({ sellerId: 1, createdAt: -1 });
productSchema.index({ name: "text", description: "text", tags: "text" });

export const Product =
  (mongoose.models.Product as mongoose.Model<IProduct>) ||
  mongoose.model<IProduct>("Product", productSchema);
