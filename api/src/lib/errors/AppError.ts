export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode: number, code: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, AppError);
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(message, 400, "VALIDATION_ERROR", details);

export const notFound = (message = "Resource not found") =>
  new AppError(message, 404, "NOT_FOUND");

export const conflict = (message: string, code = "CONFLICT") =>
  new AppError(message, 409, code);

export const forbidden = (message = "Forbidden", code = "FORBIDDEN") =>
  new AppError(message, 403, code);

export const upstream = (message = "Payment provider request failed") =>
  new AppError(message, 502, "UPSTREAM_ERROR");

export const serviceUnavailable = (
  message = "Service is not configured",
  code = "SERVICE_UNAVAILABLE"
) => new AppError(message, 503, code);
