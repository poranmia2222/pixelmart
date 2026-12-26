import { z } from "zod";

import { generateSlug } from "../../lib/slug.js";

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const publicUrl = z
  .string()
  .trim()
  .url("Must be a valid public URL")
  .refine((value) => /^https?:\/\//i.test(value), {
    message: "Must be a public http(s) URL",
  });

const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters long")
  .max(150, "Name must be at most 150 characters long")
  .refine((value) => generateSlug(value).length > 0, {
    message: "Name must contain at least one letter or number",
  });

const shortDescriptionSchema = z
  .string()
  .trim()
  .min(3, "Short description must be at least 3 characters long")
  .max(300, "Short description must be at most 300 characters long");

const descriptionSchema = z
  .string()
  .trim()
  .min(10, "Description must be at least 10 characters long")
  .max(5000, "Description must be at most 5000 characters long");

// Signed `upload:` references include the storage key, name, type, size and HMAC
// signature, so allow enough length for real filenames while keeping a hard bound.
const fileStorageKeySchema = z
  .string()
  .trim()
  .min(1, "File storage key is required")
  .max(2048, "File storage key is too long");

const numericInput = (value: unknown): unknown => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value.trim());
  return value;
};

const priceSchema = z.preprocess(
  numericInput,
  z
    .number({ error: "Must be a valid number" })
    .int("Price must be an integer in cents")
    .nonnegative("Price cannot be negative")
);

const fileSizeSchema = z.preprocess(
  numericInput,
  z
    .number({ error: "Must be a valid number" })
    .int("File size must be an integer number of bytes")
    .positive("File size must be greater than zero")
    .max(2 * 1024 * 1024 * 1024, "File size cannot exceed 2 GB")
);

const tagsSchema = z
  .array(z.string().trim().min(1).max(30))
  .max(12, "At most 12 tags are allowed");

const createProductBody = z
  .object({
    categoryId: objectId,
    name: nameSchema,
    shortDescription: shortDescriptionSchema,
    description: descriptionSchema,
    thumbnail: publicUrl,
    previewImages: z.array(publicUrl).max(12).default([]),
    fileStorageKey: fileStorageKeySchema,
    fileType: z.string().trim().min(1).max(100),
    fileSize: fileSizeSchema,
    price: priceSchema,
    discountPrice: priceSchema.optional(),
    tags: tagsSchema.default([]),
  })
  .refine(
    (data) =>
      data.discountPrice === undefined || data.discountPrice < data.price,
    {
      message: "Discount price must be lower than price",
      path: ["discountPrice"],
    }
  );

export const createProductSchema = z.object({ body: createProductBody });

export const updateProductSchema = z.object({
  params: z.object({ id: objectId }),
  body: z
    .object({
      categoryId: objectId.optional(),
      name: nameSchema.optional(),
      shortDescription: shortDescriptionSchema.optional(),
      description: descriptionSchema.optional(),
      thumbnail: publicUrl.optional(),
      previewImages: z.array(publicUrl).max(12).optional(),
      fileStorageKey: fileStorageKeySchema.optional(),
      fileType: z.string().trim().min(1).max(100).optional(),
      fileSize: fileSizeSchema.optional(),
      price: priceSchema.optional(),
      discountPrice: priceSchema.optional(),
      tags: tagsSchema.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required",
    })
    .refine(
      (data) =>
        data.price === undefined ||
        data.discountPrice === undefined ||
        data.discountPrice < data.price,
      {
        message: "Discount price must be lower than price",
        path: ["discountPrice"],
      }
    ),
});

export const productIdParamSchema = z.object({
  params: z.object({ id: objectId }),
});

export const productSlugParamSchema = z.object({
  params: z.object({
    slug: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid product slug"),
  }),
});

export const listProductsQuerySchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(20),
      q: z.string().trim().min(1).max(100).optional(),
      name: z.string().trim().min(1).max(100).optional(),
      category: z.string().trim().min(1).max(100).optional(),
      minPrice: z.coerce.number().int().nonnegative().optional(),
      maxPrice: z.coerce.number().int().nonnegative().optional(),
      minRating: z.coerce.number().min(0).max(5).optional(),
      format: z.string().trim().max(200).optional(),
      tags: z.string().trim().max(200).optional(),
      sort: z
        .enum(["newest", "oldest", "price_asc", "price_desc", "popular", "rating"])
        .default("newest"),
      status: z
        .enum(["pending", "approved", "rejected", "archived"])
        .optional(),
    })
    .refine(
      (data) =>
        data.minPrice === undefined ||
        data.maxPrice === undefined ||
        data.maxPrice >= data.minPrice,
      {
        message: "maxPrice must be greater than or equal to minPrice",
        path: ["maxPrice"],
      }
    ),
});

export const rejectProductSchema = z.object({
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

export type CreateProductInput = z.infer<typeof createProductSchema>["body"];
export type UpdateProductInput = z.infer<typeof updateProductSchema>["body"];
export type ListProductsInput = z.infer<typeof listProductsQuerySchema>["query"];
export type RejectProductInput = z.infer<typeof rejectProductSchema>["body"];
