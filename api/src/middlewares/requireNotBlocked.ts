import type { NextFunction, Request, Response } from "express";

const requireNotBlocked = (req: Request, res: Response, next: NextFunction) => {
  if (!req.authUser) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      code: "UNAUTHORIZED",
    });
    return;
  }

  if (req.authUser.isBlocked) {
    res.status(403).json({
      success: false,
      message: "Your account is blocked. Please contact support.",
      code: "ACCOUNT_BLOCKED",
    });
    return;
  }

  next();
};

export default requireNotBlocked;
