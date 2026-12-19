import type { RequestHandler } from "express";
import { z } from "zod";

export const validedRequest = (schema: z.ZodType): RequestHandler => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    next(result.error);
    return;
  }

  req.body = result.data;
  next();
};