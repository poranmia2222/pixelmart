import type { Request, Response } from "express";

import { notFound } from "../../lib/errors/AppError.js";
import { sellerApplicationService } from "./sellerApplication.service.js";

const createSellerApplication = async (req: Request, res: Response) => {
  const userId = req.authUser!.id;
  const role = req.authUser!.role;
  const application = await sellerApplicationService.createApplication(
    userId,
    role,
    req.body
  );

  res.status(201).json({
    success: true,
    message: "Seller application submitted successfully",
    data: application,
  });
};

const getMyApplication = async (req: Request, res: Response) => {
  const application = await sellerApplicationService.getMyApplication(
    req.authUser!.id
  );

  if (!application) {
    throw notFound("Seller application not found");
  }

  res.status(200).json({
    success: true,
    data: application,
  });
};

const listSellerApplications = async (req: Request, res: Response) => {
  const validated = req.validatedQuery ?? {};
  const result = await sellerApplicationService.listApplications({
    page: Number(validated.page ?? req.query.page ?? 1),
    limit: Number(validated.limit ?? req.query.limit ?? 20),
    status:
      (validated.status as "pending" | "approved" | "rejected" | undefined) ??
      (typeof req.query.status === "string"
        ? (req.query.status as "pending" | "approved" | "rejected")
        : undefined),
    q: validated.q ?? validated.name ?? validated.search,
  });

  res.status(200).json({
    success: true,
    data: result.items,
    meta: result.meta,
  });
};

const getSellerApplicationById = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const application = await sellerApplicationService.getApplicationById(id);

  res.status(200).json({
    success: true,
    data: application,
  });
};

const approveSellerApplication = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const application = await sellerApplicationService.approveApplication(
    id,
    req.authUser!.id
  );

  res.status(200).json({
    success: true,
    message: "Seller application approved",
    data: application,
  });
};

const rejectSellerApplication = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const application = await sellerApplicationService.rejectApplication(
    id,
    req.authUser!.id,
    req.body
  );

  res.status(200).json({
    success: true,
    message: "Seller application rejected",
    data: application,
  });
};

export const SellerApplicationsController = {
  createSellerApplication,
  getMyApplication,
  listSellerApplications,
  getSellerApplicationById,
  approveSellerApplication,
  rejectSellerApplication,
};
