import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { logger } from "../lib/logger.js";
import { AppError } from "../utils/app-error.js";

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "NOT_FOUND", "Route not found."));
};

function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (error instanceof ZodError) {
    const fields = Object.create(null) as Record<string, string[]>;
    for (const issue of error.issues) {
      const path = issue.path.map(String).join(".") || "request";
      (fields[path] ??= []).push(issue.message);
    }
    return new AppError(400, "VALIDATION_ERROR", "Check the request input.", fields);
  }

  if (typeof error === "object" && error !== null && "type" in error) {
    if (error.type === "entity.parse.failed") {
      return new AppError(400, "INVALID_JSON", "The request body must be valid JSON.");
    }
    if (error.type === "entity.too.large") {
      return new AppError(413, "BODY_TOO_LARGE", "The request body is too large.");
    }
  }

  return new AppError(500, "INTERNAL_ERROR", "The request could not be completed.");
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const failure = normalizeError(error);
  const requestId: string | undefined = res.locals.requestId;

  if (failure.status >= 500) {
    const errorType =
      error instanceof Error ? error.name : typeof error;
    const causeCode =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : undefined;
    logger.error("http_error", { requestId, code: failure.code, errorType, causeCode });
  }
  res.status(failure.status).json({
    error: {
      code: failure.code,
      message: failure.message,
      fields: failure.fields,
      requestId,
    },
  });
};
