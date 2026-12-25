import express, { type Request, type Response } from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import env from "./config/env.js";
import { getAuth } from "./config/auth.js";
import router from "./routes/index.js";
import globalErrorHandler from "./middlewares/globalErrorHandler.js";
import notFound from "./middlewares/notFound.js";
import {
  authRateLimit,
  chatRateLimit,
  recommendationRateLimit,
  securityHeaders,
  uploadRateLimit,
} from "./middlewares/security.js";

const app = express();

app.use(securityHeaders);
app.use(
  cors({
    origin: env.TRUSTED_ORIGINS,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-File-Name", "X-File-Type"],
  })
);

// Mount Better Auth handler before body parsing middleware.
app.all("/api/auth/*splat", authRateLimit, (req, res) => {
  return toNodeHandler(getAuth())(req, res);
});
app.use("/api/v1/uploads", uploadRateLimit);
app.use("/api/uploads", uploadRateLimit);
app.use("/api/v1/recommendations", recommendationRateLimit);
app.use("/api/recommendations", recommendationRateLimit);
app.use("/api/v1/chat", chatRateLimit);
app.use("/api/chat", chatRateLimit);

// Stripe signature verification requires the exact raw request body.
// These routes must be registered before the JSON body parser.
app.use("/api/v1/orders/webhook/stripe", express.raw({ type: "*/*" }));
app.use("/api/orders/webhook/stripe", express.raw({ type: "*/*" }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1", router);

// Category endpoints are also available at /api/categories for compatibility
// with the Category module API specification.
app.use("/api", router);

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "PixelMart API is running",
  });
});

app.use(notFound);
app.use(globalErrorHandler);

export default app;
