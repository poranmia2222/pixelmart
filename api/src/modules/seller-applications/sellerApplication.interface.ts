import type { Types } from "mongoose";

export type SellerApplicationStatus = "pending" | "approved" | "rejected";

export interface ISellerApplication {
  _id?: Types.ObjectId;
  userId: string;
  storeName: string;
  storeSlug: string;
  storeDescription: string;
  status: SellerApplicationStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
