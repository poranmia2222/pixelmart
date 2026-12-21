import mongoose, { type ClientSession } from "mongoose";

import { conflict, forbidden, notFound } from "../../lib/errors/AppError.js";
import { generateSlug } from "../../lib/slug.js";
import { SellerApplication } from "./sellerApplication.model.js";
import type {
  CreateSellerApplicationInput,
  ListSellerApplicationsInput,
  RejectSellerApplicationInput,
} from "./sellerApplication.validation.js";

type AuthUserDocument = {
  _id: mongoose.Types.ObjectId | string;
  id?: string;
  role?: string;
  isBlocked?: boolean;
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const withTransaction = async <T>(
  work: (session: ClientSession | null) => Promise<T>
): Promise<T> => {
  const session = await SellerApplication.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Transaction numbers are only allowed")) {
      // Local/dev MongoDB can run as a standalone, where sessions are unavailable.
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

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

const isDuplicateKeyError = (
  error: unknown
): error is { code: number; keyValue?: Record<string, unknown> } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === 11000;

const createApplication = async (
  userId: string,
  role: string,
  input: CreateSellerApplicationInput
) => {
  if (role !== "buyer") {
    throw forbidden("Only active buyers can apply to become sellers");
  }

  const storeSlug = generateSlug(input.storeName);
  await assertUniqueStoreSlug(storeSlug);
  await assertNoPendingApplication(userId);

  try {
    const [application] = await SellerApplication.create([
      {
        userId,
        storeName: input.storeName.trim(),
        storeSlug,
        storeDescription: input.storeDescription.trim(),
        status: "pending",
      },
    ]);
    return application;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const keyValue = error.keyValue ?? {};
      if ("userId" in keyValue) {
        throw conflict(
          "You already have a pending seller application",
          "PENDING_APPLICATION_EXISTS"
        );
      }
      if ("storeSlug" in keyValue) {
        throw conflict("Store name is already taken", "DUPLICATE_STORE_SLUG");
      }
      throw conflict(
        "Seller application conflicts with existing data",
        "DUPLICATE_APPLICATION"
      );
    }
    throw error;
  }
};

const assertNoPendingApplication = async (userId: string) => {
  const pending = await SellerApplication.findOne({
    userId,
    status: "pending",
  })
    .select("_id")
    .lean();

  if (pending) {
    throw conflict(
      "You already have a pending seller application",
      "PENDING_APPLICATION_EXISTS"
    );
  }
};

const assertUniqueStoreSlug = async (storeSlug: string) => {
  const existing = await SellerApplication.findOne({ storeSlug })
    .select("_id")
    .lean();

  if (existing) {
    throw conflict("Store name is already taken", "DUPLICATE_STORE_SLUG");
  }
};

const getMyApplication = async (userId: string) => {
  return SellerApplication.findOne({ userId }).sort({ createdAt: -1 }).lean();
};

const listApplications = async (options: ListSellerApplicationsInput) => {
  const filter: Record<string, unknown> = {};
  if (options.status) filter.status = options.status;

  const search = options.q ?? options.name ?? options.search;
  if (search) {
    filter.storeName = { $regex: escapeRegex(search), $options: "i" };
  }

  const skip = (options.page - 1) * options.limit;
  const [items, total] = await Promise.all([
    SellerApplication.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(options.limit)
      .lean(),
    SellerApplication.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.ceil(total / options.limit),
    },
  };
};

const getApplicationById = async (id: string) => {
  const application = await SellerApplication.findById(id).lean();
  if (!application) {
    throw notFound("Seller application not found");
  }
  return application;
};

const assertReviewFailure = async (
  id: string,
  session: ClientSession | null
): Promise<never> => {
  const application = await SellerApplication.findById(
    id,
    null,
    session ? { session } : undefined
  )
    .select("status")
    .lean();

  if (!application) {
    throw notFound("Seller application not found");
  }

  throw conflict(
    "Only pending seller applications can be reviewed",
    "APPLICATION_ALREADY_REVIEWED"
  );
};

const claimApplicationForReview = async (args: {
  id: string;
  adminUserId: string;
  status: "approved" | "rejected";
  rejectionReason?: string;
  session: ClientSession | null;
}) => {
  const options = args.session
    ? { returnDocument: "after" as const, session: args.session }
    : { returnDocument: "after" as const };
  const update =
    args.status === "approved"
      ? {
          $set: { status: "approved", reviewedBy: args.adminUserId, reviewedAt: new Date() },
          $unset: { rejectionReason: "" },
        }
      : {
          $set: {
            status: "rejected",
            reviewedBy: args.adminUserId,
            reviewedAt: new Date(),
            rejectionReason: args.rejectionReason,
          },
        };

  const application = await SellerApplication.findOneAndUpdate(
    { _id: args.id, status: "pending" },
    update,
    options
  ).lean();

  if (!application) {
    return assertReviewFailure(args.id, args.session);
  }

  return application;
};

const promoteApplicantToSeller = async (
  userId: string,
  session: ClientSession | null
) => {
  const users = getAuthUsersCollection();
  const options = session ? { session } : undefined;
  const user = await users.findOne(authUserFilter(userId), options);

  if (!user) {
    throw notFound("Applicant user not found");
  }
  if (user.isBlocked === true) {
    throw forbidden("Applicant account is blocked");
  }

  const result = await users.updateOne(
    authUserFilter(userId),
    { $set: { role: "seller", updatedAt: new Date() } },
    options
  );

  if (result.matchedCount === 0) {
    throw conflict("Applicant user could not be updated", "USER_UPDATE_FAILED");
  }
};

const rollbackApproval = async (id: string, adminUserId: string) => {
  const result = await SellerApplication.updateOne(
    { _id: id, status: "approved", reviewedBy: adminUserId },
    {
      $set: { status: "pending" },
      $unset: { reviewedBy: "", reviewedAt: "", rejectionReason: "" },
    }
  );

  if (result.matchedCount === 0) {
    throw conflict(
      "Approval failed and could not be rolled back",
      "APPROVAL_INCONSISTENT"
    );
  }
};

const approveApplication = async (id: string, adminUserId: string) => {
  return withTransaction(async (session) => {
    const application = await claimApplicationForReview({
      id,
      adminUserId,
      status: "approved",
      session,
    });

    try {
      await promoteApplicantToSeller(application.userId, session);
    } catch (error) {
      if (session) throw error;
      try {
        await rollbackApproval(id, adminUserId);
      } catch {
        throw conflict(
          "Approval failed and could not be rolled back",
          "APPROVAL_INCONSISTENT"
        );
      }
      throw error;
    }

    return application;
  });
};

const rejectApplication = async (
  id: string,
  adminUserId: string,
  input: RejectSellerApplicationInput
) => {
  return withTransaction(async (session) => {
    return claimApplicationForReview({
      id,
      adminUserId,
      status: "rejected",
      rejectionReason: input.rejectionReason.trim(),
      session,
    });
  });
};

export const sellerApplicationService = {
  createApplication,
  getMyApplication,
  listApplications,
  getApplicationById,
  approveApplication,
  rejectApplication,
};
