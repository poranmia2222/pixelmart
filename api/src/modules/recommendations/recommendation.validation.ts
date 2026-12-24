import { z } from "zod";

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const recommendationsQuerySchema = z.object({
  query: z.object({
    productId: objectId.optional(),
    category: z.string().trim().min(1).max(100).optional(),
    limit: z.coerce.number().int().min(1).max(20).default(8),
  }),
});

export const productRecommendationsParamSchema = z.object({
  params: z.object({ id: objectId }),
  query: z.object({
    limit: z.coerce.number().int().min(1).max(20).default(8),
  }),
});

export type RecommendationsInput = z.infer<typeof recommendationsQuerySchema>["query"];
