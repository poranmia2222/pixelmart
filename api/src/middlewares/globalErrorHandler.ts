import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { AppError } from "../lib/errors/AppError.js";

type AppErrorLike = Error & {
  statusCode?: number;
  code?: string;
  details?: unknown;
};

const isDuplicateKeyError = (err: unknown): err is { code: number; keyValue?: unknown } => {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === 11000
  );
};

const globalErrorHandler = (
  err: AppErrorLike,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  let statusCode =
    typeof err.statusCode === "number" && err.statusCode >= 400 ? err.statusCode : 500;
  let code = err.code;
  let message = err.message || "Something went wrong";
  let details = err.details;

  if (isDuplicateKeyError(err)) {
    statusCode = 409;
    code = "DUPLICATE_KEY";
    message = "A document with these unique values already exists";
    details = err.keyValue;
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = "INVALID_ID";
    message = `Invalid value for ${err.path}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    details = Object.values(err.errors).map((issue) => issue.message);
  }

  const isProduction = process.env.NODE_ENV === "production";
  const isOperational = err instanceof AppError;
  if (statusCode >= 500 && isProduction && !isOperational) {
    message = "Internal server error";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(code ? { code } : {}),
    ...(details !== undefined ? { errors: details } : {}),
  });
};

export default globalErrorHandler;
