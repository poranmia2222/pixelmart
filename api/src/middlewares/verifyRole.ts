import type { NextFunction, Request, Response } from "express";

type UserRole = "buyer" | "seller" | "admin";

export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
        code: "UNAUTHORIZED",
      });
      return;
    }

    if (!roles.includes(req.authUser.role as UserRole)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
        code: "FORBIDDEN",
      });
      return;
    }

    next();
  };
};

export const verifyRole = requireRole;
export const verifyAdmin = requireRole("admin");
export const verifySeller = requireRole("seller");
export const verifyBuyer = requireRole("buyer");

export default requireRole;
