import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodTypeAny } from "zod";
import { badRequest } from "../lib/errors/AppError.js";

const validateRequest = (schema: ZodTypeAny) => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const result = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      const parsed = result as {
        body?: Request["body"];
        query?: Request["query"];
        params?: Request["params"];
      };
      if (parsed.body !== undefined) req.body = parsed.body;
      if (parsed.query !== undefined) req.validatedQuery = parsed.query;
      if (parsed.params !== undefined) {
        Object.assign(req.params, parsed.params);
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          badRequest(
            "Validation failed",
            error.issues.map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            }))
          )
        );
        return;
      }
      next(error);
    }
  };
};

export default validateRequest;
