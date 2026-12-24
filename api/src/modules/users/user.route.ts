import { Router } from "express";

import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import requireRole from "../../middlewares/requireRole.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { UsersController } from "./user.controller.js";
import {
  listUsersQuerySchema,
  updateOwnProfileSchema,
  userIdParamSchema,
} from "./user.validation.js";

const router = Router();

router.get("/me", requireAuth, UsersController.getCurrentUser);

router.patch(
  "/me",
  requireAuth,
  requireNotBlocked,
  validateRequest(updateOwnProfileSchema),
  UsersController.updateOwnProfile
);

router.get(
  "/",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(listUsersQuerySchema),
  UsersController.listUsers
);

router.get(
  "/:id",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(userIdParamSchema),
  UsersController.getUserById
);

router.patch(
  "/:id/block",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(userIdParamSchema),
  UsersController.blockUser
);

router.patch(
  "/:id/unblock",
  requireAuth,
  requireNotBlocked,
  requireRole("admin"),
  validateRequest(userIdParamSchema),
  UsersController.unblockUser
);

export const UserRoutes = router;
