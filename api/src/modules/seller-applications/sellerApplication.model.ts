import mongoose, { Schema } from "mongoose";
import type {
  ISellerApplication,
  SellerApplicationStatus,
} from "./sellerApplication.interface.js";

const sellerApplicationSchema = new Schema<ISellerApplication>(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
    },
    storeName: {
      type: String,
      required: true,
      trim: true,
    },
    storeSlug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    storeDescription: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"] as SellerApplicationStatus[],
      default: "pending",
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    reviewedBy: {
      type: String,
      trim: true,
    },
    reviewedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "sellerApplications",
  }
);

// A buyer may have at most one pending application, but rejected applications
// are retained in the admin review history and the buyer may reapply later.
sellerApplicationSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } }
);
sellerApplicationSchema.index({ storeSlug: 1 }, { unique: true });
sellerApplicationSchema.index({ userId: 1, createdAt: -1 });
sellerApplicationSchema.index({ status: 1, createdAt: -1 });

export const SellerApplication =
  (mongoose.models.SellerApplication as mongoose.Model<ISellerApplication>) ||
  mongoose.model<ISellerApplication>(
    "SellerApplication",
    sellerApplicationSchema
  );
