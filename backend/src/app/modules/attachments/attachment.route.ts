import express, { Router } from "express";
import multer from "multer";
import { auth } from "../../middleware/checkAuth.js";
import { AppError } from "../../utils/app-error.js";
import { AttachmentController } from "./attachment.controller.js";
import { MAX_ATTACHMENT_BYTES } from "./attachment.validation.js";

const uploadBody = express.raw({
  type: "*/*",
  limit: "10mb",
});
const multipartFileParser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ATTACHMENT_BYTES, files: 1, fields: 1, parts: 3 },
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
      const messages: Record<string, string> = {
        LIMIT_UNEXPECTED_FILE: "Use exactly one File field named file (lowercase, no spaces).",
        LIMIT_FILE_COUNT: "Select only one file. Remove duplicate file rows.",
        LIMIT_FIELD_COUNT: "Remove extra text fields. The workspace ID is already in the URL.",
        LIMIT_PART_COUNT: "Remove extra form rows. Send one File row named file.",
        LIMIT_FIELD_VALUE: "Remove large text fields. Select a file using the File picker.",
        LIMIT_FIELD_KEY: "Use the short form key file.",
      };
      next(new AppError(400, "INVALID_UPLOAD_FORM", error.code + " - " +
        (messages[error.code] ?? "Recreate the form with one File field named file.")));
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
  next();
}

const router = Router({mergeParams:true});

router.post(
  "/",
  auth(),
  parseUploadRequest,
  AttachmentController.createUpload,
);
router.post(
  "/file",
  auth(),
  parseMultipartFile,
  AttachmentController.createUpload,
);
router.put("/:uploadId/content", auth(), uploadBody, AttachmentController.uploadFile);

export const UploadRoutes = router;

const attachmentRouter = Router({mergeParams:true});
attachmentRouter.get(
  "/:attachmentId/download",
  auth(),
  AttachmentController.download,
);

export const AttachmentRoutes = attachmentRouter;
