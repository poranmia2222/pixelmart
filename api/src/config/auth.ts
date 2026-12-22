import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import mongoose from "mongoose";
import env from "./env.js";

const createAuth = () => {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection is not ready. Initialize auth after connectDB().");
  }

  const client = mongoose.connection.getClient();

  return betterAuth({
    appName: "PixelMart",
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: env.TRUSTED_ORIGINS,
    database: mongodbAdapter(db, { client }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: "buyer",
          input: false,
        },
        isBlocked: {
          type: "boolean",
          required: true,
          defaultValue: false,
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          input: true,
        },
        location: {
          type: "string",
          required: false,
          input: true,
        },
        bio: {
          type: "string",
          required: false,
          input: true,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // 1 day
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    advanced: {
      useSecureCookies: env.NODE_ENV === "production",
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: env.NODE_ENV === "production" ? "none" : "lax",
        secure: env.NODE_ENV === "production",
      },
    },
  });
};

export type Auth = ReturnType<typeof createAuth>;

let _auth: Auth | null = null;

export const getAuth = (): Auth => {
  if (_auth) return _auth;
  _auth = createAuth();
  return _auth;
};
