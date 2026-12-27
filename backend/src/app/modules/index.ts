import { slaRouter } from "./sla/routes.js";
import { aiRouter } from "./ai/routes.js";
import {feedbackRouter} from "./ticket/feedback.route.js";
import {SavedReplyRoutes} from "./saved-reply/saved-reply.route.js";
import {ArticleRoutes} from "./article/article.route.js";
import {UploadRoutes, AttachmentRoutes} from "./attachments/attachment.route.js";
import { reportRouter } from "./reports/routes.js";
import { messageRouter } from "./ticket/messages/routes.js";
import { activityRouter } from "./ticket/activity/routes.js";
import { updateTicketRouter } from "./ticket/update/routes.js";
import { detailTicketRouter } from "./ticket/detail/routes.js";
import { listTicketRouter } from "./ticket/list/routes.js";
import { createTicketRouter } from "./ticket/create/routes.js";
import { Router } from "express";
import type { Database } from "../lib/database.js";
import { createHealthRoutes } from "./health/health.routes.js";

export function createApiRoutes(database: Database): Router {
  const router = Router();
  router.use(createHealthRoutes(database));
  router.use("/workspaces/:workspaceId", slaRouter);
  router.use("/workspaces/:workspaceId", aiRouter);
  router.use("/workspaces/:workspaceId/uploads",UploadRoutes);
  router.use("/workspaces/:workspaceId/attachments",AttachmentRoutes);
  router.use("/workspaces/:workspaceId/articles",ArticleRoutes);
  router.use("/workspaces/:workspaceId/saved-replies",SavedReplyRoutes);
  router.use("/workspaces/:workspaceId/tickets",feedbackRouter);
  router.use("/workspaces/:workspaceId/reports", reportRouter);
  router.use("/workspaces/:workspaceId/tickets", createTicketRouter, listTicketRouter, detailTicketRouter, updateTicketRouter, activityRouter, messageRouter);
  return router;
}
