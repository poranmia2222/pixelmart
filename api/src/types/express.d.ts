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
        status?: string;
        paymentStatus?: string;
        buyerId?: string;
        sellerId?: string;
        productId?: string;
        category?: string;
        minPrice?: number;
        maxPrice?: number;
        minRating?: number;
        format?: string;
        role?: "buyer" | "seller" | "admin";
        isBlocked?: boolean;
        tags?: string;
        token?: string;
        expires?: number;
        sort?: "newest" | "oldest" | "price_asc" | "price_desc" | "popular" | "rating";
      };
    }
  }
}

export {};
