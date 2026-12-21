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
    // Roles can be changed server-side (for example, buyer -> seller on
    // application approval). Bypass Better Auth's cookie cache so middleware
    // always sees the current role from the canonical user record.
    query: { disableCookieCache: true },
  });

  if (!session) return null;
  return session as unknown as AuthContext;
};

const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await getAuthContext(req);

    if (!session) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
        code: "UNAUTHORIZED",
      });
      return;
    }

    req.authSession = session.session;
    req.authUser = session.user;
    next();
  } catch (error) {
    next(error);
  }
};

export default requireAuth;
