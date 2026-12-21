import { z } from "zod";

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const createCheckoutSchema = z.object({
  body: z
    .object({
      productId: objectId,
    })
    .strict(),
});

export const listOrdersQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    paymentStatus: z
      .enum(["pending", "paid", "partially_refunded", "failed", "refunded"])
      .optional(),
    status: z.enum(["pending", "completed", "cancelled", "refunded"]).optional(),
    sort: z.enum(["newest", "oldest"]).default("newest"),
  }),
});

export const sellerListOrdersQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    paymentStatus: z
      .enum(["pending", "paid", "partially_refunded", "failed", "refunded"])
      .optional(),
    status: z.enum(["pending", "completed", "cancelled", "refunded"]).optional(),
    productId: objectId.optional(),
    q: z.string().trim().min(1).max(120).optional(),
    sort: z.enum(["newest", "oldest"]).default("newest"),
  }),
});

export const adminListOrdersQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    paymentStatus: z
      .enum(["pending", "paid", "partially_refunded", "failed", "refunded"])
      .optional(),
    status: z.enum(["pending", "completed", "cancelled", "refunded"]).optional(),
    buyerId: z.string().trim().min(1).max(128).optional(),
    sellerId: z.string().trim().min(1).max(128).optional(),
    productId: objectId.optional(),
    q: z.string().trim().min(1).max(120).optional(),
    sort: z.enum(["newest", "oldest"]).default("newest"),
  }),
});

export const orderIdParamSchema = z.object({
  params: z.object({ id: objectId }),
});

export const sessionIdParamSchema = z.object({
  params: z.object({
    sessionId: z.string().trim().min(1).max(200),
  }),
});

export const downloadFileQuerySchema = z.object({
  query: z.object({
    token: z.string().trim().min(1).max(200),
    expires: z.coerce.number().int().positive(),
  }),
});

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>["body"];
export type ListOrdersInput = z.infer<typeof listOrdersQuerySchema>["query"];
export type SellerListOrdersInput = z.infer<typeof sellerListOrdersQuerySchema>["query"];
export type AdminListOrdersInput = z.infer<typeof adminListOrdersQuerySchema>["query"];
