import type { Request, Response } from "express";
import { chatService } from "./chat.service.js";
import type { SendChatMessageInput } from "./chat.validation.js";

const sendMessage = async (req: Request, res: Response) => {
  const user = req.authUser!;
  const { message } = req.body as SendChatMessageInput;
  const result = await chatService.sendMessage(
    { id: user.id, role: user.role, name: user.name, email: user.email },
    message
  );
  res.status(200).json({ success: true, data: result });
};

const getHistory = async (req: Request, res: Response) => {
  const user = req.authUser!;
  const result = await chatService.getHistory(user.id);
  res.status(200).json({ success: true, data: result });
};

const clearHistory = async (req: Request, res: Response) => {
  const user = req.authUser!;
  const result = await chatService.clearHistory(user.id);
  res.status(200).json({ success: true, data: result });
};

export const ChatController = {
  sendMessage,
  getHistory,
  clearHistory,
};
