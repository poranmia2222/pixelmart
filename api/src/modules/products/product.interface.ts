import type { Types } from "mongoose";

export type ProductStatus = "pending" | "approved" | "rejected" | "archived";

export interface IProduct {
  _id?: Types.ObjectId;
  sellerId: string;
  categoryId: Types.ObjectId;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  thumbnail: string;
  previewImages: string[];
  fileStorageKey: string;
  fileType: string;
  fileSize: number;
  price: number;
  discountPrice?: number;
  tags: string[];
  status: ProductStatus;
  rejectionReason?: string;
  totalSales: number;
  averageRating: number;
  totalReviews: number;
  createdAt?: Date;
  updatedAt?: Date;
}
