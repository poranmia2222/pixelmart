
import mongoose, { Schema } from "mongoose";
import { IProduct } from "./product.interface.js";

const productSchema = new Schema<IProduct>(
  {
    // sellerId: {
    //   type: Schema.Types.ObjectId,
    //   ref: "User",
    //   required: true,
    //   index: true,
    // },

    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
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
    },

    previewImages: {
      type: [String],
      default: [],
    },

    fileStorageKey: {
      type: String,
      required: true,
      select: false,
    },

    fileType: {
      type: String,
      required: true,
    },

    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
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
      index: true,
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
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Search and filtering indexes
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, totalSales: -1 });
productSchema.index({ categoryId: 1, status: 1 });
productSchema.index({
  name: "text",
  description: "text",
  tags: "text",
});

export const Product =
  (mongoose.models.Product as mongoose.Model<IProduct>) ||
  mongoose.model<IProduct>("Product", productSchema);
