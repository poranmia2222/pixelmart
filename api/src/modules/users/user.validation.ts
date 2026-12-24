import { z } from "zod";

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const listUsersQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    role: z.enum(["buyer", "seller", "admin"]).optional(),
    isBlocked: z.coerce.boolean().optional(),
    q: z.string().trim().min(1).max(100).optional(),
  }),
});

export const userIdParamSchema = z.object({
  params: z.object({ id: objectId }),
});

export const updateOwnProfileSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      phone: z.string().trim().max(50).nullable().optional(),
      location: z.string().trim().max(150).nullable().optional(),
      bio: z.string().trim().max(1000).nullable().optional(),
      image: z.string().trim().max(2048).nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required",
    }),
});

export type ListUsersInput = z.infer<typeof listUsersQuerySchema>["query"];
export type UpdateOwnProfileInput = z.infer<typeof updateOwnProfileSchema>["body"];
