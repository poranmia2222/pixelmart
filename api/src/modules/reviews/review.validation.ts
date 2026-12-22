import { z } from "zod";

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const rating = z
  .number()
  .int("Rating must be a whole number")
  .min(1, "Rating must be between 1 and 5")
  .max(5, "Rating must be between 1 and 5");

/** Strip control characters and normalize whitespace; rendered as plain text. */
const sanitizeText = (value: string): string =>
  value
    .replace(/\r\n?/g, "\n")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const comment = z
  .string()
  .max(2000, "Review comment is too long")
  .transform(sanitizeText)
  .pipe(
    z
      .string()
      .min(3, "Review comment must be at least 3 characters")
      .max(1000, "Review comment must be at most 1000 characters")
  );

const moderationReason = z
  .string()
  .max(1000, "Moderation reason is too long")
  .transform(sanitizeText)
  .pipe(
    z
      .string()
      .min(3, "Moderation reason must be at least 3 characters")
      .max(300, "Moderation reason must be at most 300 characters")
  );

const sort = z.enum(["newest", "oldest", "highest", "lowest"]).default("newest");

export const createReviewSchema = z.object({
  body: z
    .object({
      productId: objectId,
      rating,
      comment,
    })
    .strict(),
});

export const updateReviewSchema = z.object({
  params: z.object({ id: objectId }),
  body: z
    .object({
      rating: rating.optional(),
      comment: comment.optional(),
    })
    .strict()
    .refine((value) => value.rating !== undefined || value.comment !== undefined, {
      message: "Provide a rating or comment to update",
    }),
});

export const reviewIdParamSchema = z.object({
  params: z.object({ id: objectId }),
});

export const productIdParamSchema = z.object({
  params: z.object({ productId: objectId }),
});

export const listProductReviewsQuerySchema = z.object({
  params: z.object({ productId: objectId }),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    sort,
  }),
});

export const listMyReviewsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    productId: objectId.optional(),
    sort,
  }),
});

export const listSellerReviewsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    productId: objectId.optional(),
    rating: z.coerce.number().int().min(1).max(5).optional(),
    sort,
  }),
});

export const listAdminReviewsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    q: z.string().trim().min(1).max(120).optional(),
    productId: objectId.optional(),
    buyerId: z.string().trim().min(1).max(128).optional(),
    rating: z.coerce.number().int().min(1).max(5).optional(),
    moderationStatus: z.enum(["visible", "hidden"]).optional(),
    sort,
  }),
});

export const adminReviewIdParamSchema = z.object({
  params: z.object({ id: objectId }),
});

export const hideReviewSchema = z.object({
  params: z.object({ id: objectId }),
  body: z
    .object({
      reason: moderationReason,
    })
    .strict(),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>["body"];
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>["body"];
export type ListProductReviewsInput = z.infer<
  typeof listProductReviewsQuerySchema
>["query"];
export type ListMyReviewsInput = z.infer<typeof listMyReviewsQuerySchema>["query"];
export type ListSellerReviewsInput = z.infer<
  typeof listSellerReviewsQuerySchema
>["query"];
export type ListAdminReviewsInput = z.infer<
  typeof listAdminReviewsQuerySchema
>["query"];
