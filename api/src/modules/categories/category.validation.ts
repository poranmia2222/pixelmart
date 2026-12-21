import { z } from "zod";

import { generateSlug } from "../../lib/slug.js";

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters long")
  .max(100, "Name must be at most 100 characters long")
  .refine((value) => generateSlug(value).length > 0, {
    message: "Name must contain at least one letter or number",
  });

const descriptionSchema = z
  .string()
  .trim()
  .max(500, "Description must be at most 500 characters long")
  .optional();

const imageSchema = z
  .string()
  .trim()
  .url("Image must be a valid public URL")
  .refine((value) => /^https?:\/\//i.test(value), {
    message: "Image must be a public http(s) URL",
  })
  .optional();

export const createCategorySchema = z.object({
  body: z.object({
    name: nameSchema,
    description: descriptionSchema,
    image: imageSchema,
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({ id: objectId }),
  body: z
    .object({
      name: nameSchema.optional(),
      description: descriptionSchema,
      image: imageSchema,
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required",
    }),
});

export const categoryIdParamSchema = z.object({
  params: z.object({ id: objectId }),
});

export const listCategoriesQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    name: z.string().trim().min(1).max(100).optional(),
  }),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>["body"];
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>["body"];
