import type { AuthSession, AuthUser } from "../middlewares/requireAuth.js";

declare global {
  namespace Express {
    interface Request {
      authSession?: AuthSession;
      authUser?: AuthUser;
      validatedQuery?: {
        page?: number;
        limit?: number;
        name?: string;
        q?: string;
        search?: string;
        status?: "pending" | "approved" | "rejected";
      };
    }
  }
}

export {};
