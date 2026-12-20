
import { Types } from "mongoose";

export type ProductStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "archived";

export interface IProduct {
//   sellerId: Types.ObjectId;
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

  createdAt: Date;
  updatedAt: Date;
}
