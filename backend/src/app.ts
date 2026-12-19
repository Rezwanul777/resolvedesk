import cors from "cors";
import express from "express";
import helmet from "helmet";
import type { Env } from "./app/config/env.js";
import type { Database } from "./app/lib/database.js";
import { errorHandler, notFound } from "./app/middleware/error-handler.js";
import { requestContext } from "./app/middleware/request-context.js";
import { createApiRoutes } from "./app/modules/index.js";
import { AppError } from "./app/utils/app-error.js";
import { sendResponse } from "./app/utils/send-response.js";

interface AppDependencies {
  config: Pick<Env, "APP_ORIGIN">;
  database: Database;
}

export function createApp({ config, database }: AppDependencies) {
  const app = express();

  app.disable("x-powered-by");
  app.use(requestContext);
  app.use(helmet());
  app.use(cors({ origin: config.APP_ORIGIN, credentials: true }));
  app.use((req, _res, next) => {
    const origin = req.get("Origin");
    const safeMethod = ["GET", "HEAD", "OPTIONS"].includes(req.method);
    if (origin && !safeMethod && origin !== config.APP_ORIGIN) {
      next(new AppError(403, "ORIGIN_NOT_ALLOWED", "Request origin is not allowed."));
      return;
    }
    next();
  });
  app.use(express.json({ limit: "64kb" }));

  app.get("/", (_req, res) => {
    sendResponse(res, 200, { service: "resolvedesk-api", health: "/api/v1/health" });
  });

  app.use("/api/v1", createApiRoutes(database));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
