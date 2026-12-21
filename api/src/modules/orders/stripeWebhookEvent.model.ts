import mongoose, { Schema } from "mongoose";

export type StripeWebhookEventStatus = "processing" | "processed" | "failed";

export interface IStripeWebhookEvent {
  _id?: mongoose.Types.ObjectId;
  eventId: string;
  type: string;
  status: StripeWebhookEventStatus;
  attempts: number;
  stripeCreatedAt?: Date;
  processedAt?: Date;
  lastError?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const stripeWebhookEventSchema = new Schema<IStripeWebhookEvent>(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["processing", "processed", "failed"],
      default: "processing",
    },
    attempts: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    stripeCreatedAt: {
      type: Date,
    },
    processedAt: {
      type: Date,
    },
    lastError: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "stripeWebhookEvents",
  }
);

stripeWebhookEventSchema.index({ status: 1, createdAt: -1 });

export const StripeWebhookEvent =
  (mongoose.models.StripeWebhookEvent as mongoose.Model<IStripeWebhookEvent>) ||
  mongoose.model<IStripeWebhookEvent>("StripeWebhookEvent", stripeWebhookEventSchema);
