import { z } from "zod";

export const sendChatMessageSchema = z.object({
  body: z.object({
    message: z
      .string()
      .trim()
      .min(1, "Message is required")
      .max(1000, "Message is too long (max 1000 characters)"),
  }),
});

export type SendChatMessageInput = z.infer<typeof sendChatMessageSchema>["body"];
