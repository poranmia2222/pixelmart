import mongoose from "mongoose";

import { badRequest, conflict, forbidden, notFound } from "../../lib/errors/AppError.js";
import type { ListUsersInput, UpdateOwnProfileInput } from "./user.validation.js";

type AuthUserDocument = {
  _id: mongoose.Types.ObjectId | string;
  id?: string;
  name?: string;
  email?: string;
  image?: string | null;
  role?: string;
  isBlocked?: boolean;
  phone?: string | null;
  location?: string | null;
  bio?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getAuthUsersCollection = () => {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection is not ready");
  }
  return db.collection<AuthUserDocument>("user");
};

const authUserFilter = (userId: string) => {
  const objectId = mongoose.Types.ObjectId.isValid(userId)
    ? new mongoose.Types.ObjectId(userId)
    : userId;

  return {
    $or: [{ _id: objectId }, { _id: userId }, { id: userId }],
  };
};

const sanitizeUser = (user: AuthUserDocument) => {
  const { _id: _unused, ...plain } = user;
  return plain;
};

const getCurrentUser = async (userId: string) => {
  const user = await getAuthUsersCollection().findOne(authUserFilter(userId));
  if (!user) throw notFound("User not found");
  return sanitizeUser(user);
};

const updateOwnProfile = async (userId: string, input: UpdateOwnProfileInput) => {
  if ("image" in input && input.image && !/^https?:\/\//i.test(input.image)) {
    throw badRequest("Profile image must be a public http(s) URL or null", [
      { path: "image", message: "Must be a public http(s) URL" },
    ]);
  }

  const result = await getAuthUsersCollection().findOneAndUpdate(
    { ...authUserFilter(userId), isBlocked: { $ne: true } },
    { $set: { ...input, updatedAt: new Date() } },
    { returnDocument: "after" }
  );

  if (!result) throw forbidden("Your account is blocked");
  return sanitizeUser(result);
};

const listUsers = async (options: ListUsersInput) => {
  const filter: Record<string, unknown> = {};
  if (options.role) filter.role = options.role;
  if (options.isBlocked !== undefined) filter.isBlocked = options.isBlocked;
  if (options.q) {
    const pattern = escapeRegex(options.q);
    filter.$or = [
      { name: { $regex: pattern, $options: "i" } },
      { email: { $regex: pattern, $options: "i" } },
    ];
  }

  const collection = getAuthUsersCollection();
  const skip = (options.page - 1) * options.limit;
  const [items, total] = await Promise.all([
    collection.find(filter).sort({ createdAt: -1 }).skip(skip).limit(options.limit).toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    items: items.map(sanitizeUser),
    meta: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.ceil(total / options.limit),
    },
  };
};

const getUserById = async (userId: string) => {
  const user = await getAuthUsersCollection().findOne(authUserFilter(userId));
  if (!user) throw notFound("User not found");
  return sanitizeUser(user);
};

const assertTargetIsNotAdmin = async (target: AuthUserDocument) => {
  if (target.role === "admin") {
    throw conflict("Admin accounts cannot be blocked", "ADMIN_CANNOT_BE_BLOCKED");
  }
};

const setBlocked = async (targetUserId: string, adminUserId: string, blocked: boolean) => {
  const collection = getAuthUsersCollection();
  const target = await collection.findOne(authUserFilter(targetUserId));
  if (!target) throw notFound("User not found");

  const targetId = String(target.id ?? target._id);
  if (targetId === adminUserId) {
    throw badRequest("You cannot change your own block status");
  }
  if (blocked) await assertTargetIsNotAdmin(target);
  if (target.isBlocked === blocked) {
    throw conflict(blocked ? "User is already blocked" : "User is already unblocked");
  }

  const result = await collection.updateOne(
    authUserFilter(targetUserId),
    { $set: { isBlocked: blocked, updatedAt: new Date() } }
  );
  if (result.matchedCount === 0) throw notFound("User not found");

  // Invalidate existing sessions so the block takes effect immediately.
  try {
    const db = mongoose.connection.db;
    if (db) await db.collection("session").deleteMany({ userId: targetId });
  } catch {
    // Block state is enforced server-side on every authenticated request via
    // requireNotBlocked, so session cleanup failing is non-fatal.
  }

  const updated = await collection.findOne(authUserFilter(targetUserId));
  return updated ? sanitizeUser(updated) : { id: targetId, isBlocked: blocked };
};

export const userService = {
  getCurrentUser,
  updateOwnProfile,
  listUsers,
  getUserById,
  blockUser: (userId: string, adminUserId: string) => setBlocked(userId, adminUserId, true),
  unblockUser: (userId: string, adminUserId: string) => setBlocked(userId, adminUserId, false),
};
