import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { logger } from "../lib/logger.js";

export const requestContext: RequestHandler = (req, res, next) => {
  const requestId = randomUUID();
  const started = performance.now();

  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  res.on("finish", () => {
    logger.info("http_request", {
      requestId,
      method: req.method,
      status: res.statusCode,
      durationMs: Math.round(performance.now() - started),
    });
  });
  next();
};
