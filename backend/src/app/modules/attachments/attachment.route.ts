import express, { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { AttachmentController } from "./attachment.controller.js";
import { CreateUploadIntentSchema } from "./attachment.validation.js";

const uploadBody = express.raw({
  type: ["application/pdf", "image/png", "image/jpeg"],
  limit: "10mb",
});
const router = Router();

router.post(
  "/",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  validedRequest(CreateUploadIntentSchema),
  AttachmentController.createIntent,
);
router.put("/:uploadId/content", uploadBody, AttachmentController.uploadFile);

export const UploadRoutes = router;

const attachmentRouter = Router();
attachmentRouter.get(
  "/workspace/:workspaceId",
  auth(Role.CUSTOMER),
  AttachmentController.listWorkspace,
);
attachmentRouter.get(
  "/:attachmentId/download",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  AttachmentController.download,
);

export const AttachmentRoutes = attachmentRouter;
