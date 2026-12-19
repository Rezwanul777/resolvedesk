import type { RequestHandler } from "express";
import { z } from "zod";

/** Read parsed, normalized input from res.locals.input in the controller. */
export function validateRequest<T extends z.ZodType>(schema: T): RequestHandler {
  return async (req, res, next) => {
    res.locals.input = await schema.parseAsync({
      body: req.body,
      params: req.params,
      query: req.query,
    });
    next();
  };
}
