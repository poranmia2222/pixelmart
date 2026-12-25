import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export type ChatRole = "user" | "model";

export interface IChatMessage {
  role: ChatRole;
  content: string;
  createdAt: Date;
}

export interface IChatConversation {
  userId: string;
  messages: IChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export type ChatConversationDocument = HydratedDocument<IChatConversation>;

const chatMessageSchema = new Schema<IChatMessage>(
  {
    role: { type: String, enum: ["user", "model"], required: true },
    content: { type: String, required: true, maxlength: 4000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const chatConversationSchema = new Schema<IChatConversation>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    messages: { type: [chatMessageSchema], default: [] },
  },
  { timestamps: true }
);

export const ChatConversation: Model<IChatConversation> =
  (mongoose.models.ChatConversation as Model<IChatConversation>) ||
  mongoose.model<IChatConversation>("ChatConversation", chatConversationSchema);
