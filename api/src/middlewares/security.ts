import type { NextFunction, Request, Response } from "express";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

const securityHeaders = (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
};

// Small in-memory limiter for abuse-prone endpoints. Multi-instance deployments
// should replace this with a shared store (e.g. Redis).
const rateLimit = (options: { windowMs: number; max: number; scope: string }) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      req.ip ||
      (Array.isArray(req.headers["x-forwarded-for"])
        ? req.headers["x-forwarded-for"][0]
        : req.headers["x-forwarded-for"]) ||
      "unknown";
    const key = `${options.scope}:${String(ip)}`;
    const now = Date.now();
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (current.count >= options.max) {
      res.status(429).json({
        success: false,
        message: "Too many requests. Please try again later.",
        code: "RATE_LIMITED",
      });
      return;
    }

    current.count += 1;
    next();
  };
};

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  scope: "auth",
});

const uploadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  scope: "uploads",
});

const recommendationRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  scope: "recommendations",
});

const chatRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  scope: "chat",
});

export {
  securityHeaders,
  authRateLimit,
  uploadRateLimit,
  recommendationRateLimit,
  chatRateLimit,
};
