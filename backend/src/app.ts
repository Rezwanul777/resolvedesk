import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import type { Env } from "./app/config/env.js";
import type { Database } from "./app/lib/database.js";
import { errorHandler, notFound } from "./app/middleware/error-handler.js";
import { requestContext } from "./app/middleware/request-context.js";
import { createApiRoutes } from "./app/modules/index.js";
import { AppError } from "./app/utils/app-error.js";
import { UserRoutes } from "./app/modules/user/user.route.js";
import { AuthRoutes } from "./app/modules/auth/auth.route.js";
import { AdminRoutes } from "./app/modules/admin/admin.route.js";
import { TicketRoutes } from "./app/modules/ticket/ticket.route.js";
import { AttachmentRoutes, UploadRoutes } from "./app/modules/attachments/attachment.route.js";
import { SavedReplyRoutes } from "./app/modules/saved-reply/saved-reply.route.js";
import { ArticleRoutes } from "./app/modules/article/article.route.js";
import { WorkspaceSettingsRoutes } from "./app/modules/workspace-settings/workspace-settings.route.js";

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
  app.use(cookieParser());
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
    res.status(200).json({
      data: { service: "resolvedesk-api", health: "/api/v1/health" },
    });
  });

  app.use("/api/v1", createApiRoutes(database));
  app.use("/api/v1/auth", AuthRoutes);
  app.use("/api/v1/user", UserRoutes);
  app.use("/api/v1/admin", AdminRoutes);
  app.use("/api/v1/tickets", TicketRoutes);
  app.use("/api/v1/uploads", UploadRoutes);
  app.use("/api/v1/attachments", AttachmentRoutes);
  app.use("/api/v1/saved-replies", SavedReplyRoutes);
  app.use("/api/v1/articles", ArticleRoutes);
  app.use("/api/v1/workspaces", WorkspaceSettingsRoutes);



  app.use(notFound);
  app.use(errorHandler);
  return app;
}
