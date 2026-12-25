import { Router } from "express";
import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { ChatController } from "./chat.controller.js";
import { sendChatMessageSchema } from "./chat.validation.js";

const router = Router();

router.post(
  "/message",
  requireAuth,
  requireNotBlocked,
  validateRequest(sendChatMessageSchema),
  ChatController.sendMessage
);

router.get("/history", requireAuth, requireNotBlocked, ChatController.getHistory);

router.delete("/history", requireAuth, requireNotBlocked, ChatController.clearHistory);

export const ChatRoutes = router;
