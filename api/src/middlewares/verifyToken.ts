import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { getAuth } from "../config/auth.js";

export type AuthSession = {
  id: string;
  userId: string;
  expiresAt: Date;
  token: string;
  [key: string]: unknown;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: "buyer" | "seller" | "admin" | string;
  isBlocked: boolean;
  createdAt: Date;
  updatedAt: Date;
  [key: string]: unknown;
};

export type AuthContext = {
  session: AuthSession;
  user: AuthUser;
};

export const getAuthContext = async (req: Request): Promise<AuthContext | null> => {
  const session = await getAuth().api.getSession({
    headers: fromNodeHeaders(req.headers),
    // Role changes must be reflected immediately by protected middleware.
    query: { disableCookieCache: true },
  });

  if (!session) return null;
  return session as unknown as AuthContext;
};

export const verifyToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const context = await getAuthContext(req);

    if (!context) {
      res.status(401).json({
        success: false,
        message: "Authentication required or session has expired",
        code: "INVALID_OR_EXPIRED_SESSION",
      });
      return;
    }

    req.authSession = context.session;
    req.authUser = context.user;
    next();
  } catch (error) {
    next(error);
  }
};

export default verifyToken;
