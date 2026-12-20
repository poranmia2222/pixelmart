import type { Request, Response } from "express";

const notFound = (_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    code: "NOT_FOUND",
  });
};

export default notFound;
