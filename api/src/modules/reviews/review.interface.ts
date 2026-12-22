import type { Types } from "mongoose";

export type ReviewModerationStatus = "visible" | "hidden";

export interface IReview {
  _id?: Types.ObjectId;
  productId: Types.ObjectId;
  buyerId: string;
  orderId: Types.ObjectId;
  /** Snapshot of the verified buyer's display name, set server-side from the session. */
  reviewerName: string;
  rating: number;
  comment: string;
  moderationStatus: ReviewModerationStatus;
  moderatedBy?: string | null;
  moderationReason?: string | null;
  moderatedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
