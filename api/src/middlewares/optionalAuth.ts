import type { NextFunction, Request, Response } from "express";

import { getAuthContext } from "./verifyToken.js";

const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const context = await getAuthContext(req);
    if (context) {
      req.authSession = context.session;
      req.authUser = context.user;
    }
    next();
  } catch (error) {
    next(error);
  }
};

export default optionalAuth;
