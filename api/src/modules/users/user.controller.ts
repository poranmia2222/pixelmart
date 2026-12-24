import type { Request, Response } from "express";

import { userService } from "./user.service.js";

const getCurrentUser = async (req: Request, res: Response) => {
  const user = await userService.getCurrentUser(req.authUser!.id);
  res.status(200).json({ success: true, data: user });
};

const updateOwnProfile = async (req: Request, res: Response) => {
  const user = await userService.updateOwnProfile(req.authUser!.id, req.body);
  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: user,
  });
};

const listUsers = async (req: Request, res: Response) => {
  const query = req.validatedQuery ?? {};
  const result = await userService.listUsers({
    page: Number(query.page ?? 1),
    limit: Number(query.limit ?? 20),
    role: query.role,
    isBlocked: query.isBlocked,
    q: query.q,
  });
  res.status(200).json({
    success: true,
    data: result.items,
    meta: result.meta,
  });
};

const getUserById = async (req: Request, res: Response) => {
  const user = await userService.getUserById(req.params.id as string);
  res.status(200).json({ success: true, data: user });
};

const blockUser = async (req: Request, res: Response) => {
  const user = await userService.blockUser(req.params.id as string, req.authUser!.id);
  res.status(200).json({
    success: true,
    message: "User blocked",
    data: user,
  });
};

const unblockUser = async (req: Request, res: Response) => {
  const user = await userService.unblockUser(req.params.id as string, req.authUser!.id);
  res.status(200).json({
    success: true,
    message: "User unblocked",
    data: user,
  });
};

export const UsersController = {
  getCurrentUser,
  updateOwnProfile,
  listUsers,
  getUserById,
  blockUser,
  unblockUser,
};
