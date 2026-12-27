import express, { Router } from "express";
import multer from "multer";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { AppError } from "../../utils/app-error.js";
import { AttachmentController } from "./attachment.controller.js";
import { CreateUploadIntentSchema, MAX_ATTACHMENT_BYTES } from "./attachment.validation.js";

const uploadBody = express.raw({
  type: "*/*",
  limit: "10mb",
});
const multipartFileParser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ATTACHMENT_BYTES, files: 1, fields: 1, parts: 2 },
}).single("file");

function parseMultipartFile(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  multipartFileParser(req, res, (error) => {
    if (!error) {
      next();
      return;
    }
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        next(new AppError(413, "FILE_TOO_LARGE", "Files must be 10 MB or smaller."));
        return;
      }
      next(new AppError(400, "INVALID_UPLOAD_FORM", "Send one file in the 'file' field and workspaceId as a text field."));
      return;
    }
    next(error);
  });
}

function parseUploadRequest(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  if (req.is("multipart/form-data")) {
    parseMultipartFile(req, res, next);
    return;
  }
  validedRequest(CreateUploadIntentSchema)(req, res, next);
}

const router = Router();

router.post(
  "/",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  parseUploadRequest,
  AttachmentController.createUpload,
);
router.post(
  "/file",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  parseMultipartFile,
  AttachmentController.createUpload,
);
router.put("/:uploadId/content", uploadBody, AttachmentController.uploadFile);

export const UploadRoutes = router;

const attachmentRouter = Router();
attachmentRouter.get(
  "/:attachmentId/download",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  AttachmentController.download,
);

export const AttachmentRoutes = attachmentRouter;
