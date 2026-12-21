import { z } from "zod";

import { generateSlug } from "../../lib/slug.js";

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const storeNameSchema = z
  .string()
  .trim()
  .min(2, "Store name must be at least 2 characters long")
  .max(100, "Store name must be at most 100 characters long")
  .refine((value) => generateSlug(value).length > 0, {
    message: "Store name must contain at least one letter or number",
  });

const storeDescriptionSchema = z
  .string()
  .trim()
  .min(3, "Store description must be at least 3 characters long")
  .max(1000, "Store description must be at most 1000 characters long");

export const createSellerApplicationSchema = z.object({
  body: z.object({
    storeName: storeNameSchema,
    storeDescription: storeDescriptionSchema,
  }),
});

export const sellerApplicationIdParamSchema = z.object({
  params: z.object({ id: objectId }),
});

export const rejectSellerApplicationSchema = z.object({
  params: z.object({ id: objectId }),
  body: z
    .object({
      rejectionReason: z.string().trim().min(1).max(500).optional(),
      reason: z.string().trim().min(1).max(500).optional(),
    })
    .refine((data) => Boolean(data.rejectionReason || data.reason), {
      message: "Rejection reason is required",
      path: ["rejectionReason"],
    })
    .transform((data) => ({
      rejectionReason: data.rejectionReason ?? data.reason ?? "",
    })),
});

export const listSellerApplicationsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    status: z.enum(["pending", "approved", "rejected"]).optional(),
    q: z.string().trim().min(1).max(100).optional(),
    name: z.string().trim().min(1).max(100).optional(),
    search: z.string().trim().min(1).max(100).optional(),
  }),
});

export type CreateSellerApplicationInput = z.infer<
  typeof createSellerApplicationSchema
>["body"];
export type RejectSellerApplicationInput = z.infer<
  typeof rejectSellerApplicationSchema
>["body"];
export type ListSellerApplicationsInput = z.infer<
  typeof listSellerApplicationsQuerySchema
>["query"];
