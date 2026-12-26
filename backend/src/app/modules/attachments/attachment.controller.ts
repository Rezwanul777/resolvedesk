import { actor, workspaceBody } from "../shared/workspace-access.js";
import { z } from "zod";
import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { AppError } from "../../utils/app-error.js";
import {
  createUploadIntent,
  getAttachmentDownload,
  uploadFileDirectly,
  uploadContent,
} from "./attachment.service.js";
import { CreateUploadIntentSchema } from "./attachment.validation.js";

function param(req: Request, name: string): string {
  const value = req.params[name];
  const resolved = Array.isArray(value) ? value[0] : value;
  if (!resolved) throw new Error(`${name} is required.`);
  return z.uuid().parse(resolved);
}

const createUpload = catchAsync(async (req: Request, res: Response) => {
  if (req.is("multipart/form-data") && !req.file) {
    throw new AppError(400, "FILE_REQUIRED", "Select a file using the 'file' form-data field.");
  }
  const result = req.file
    ? await uploadFileDirectly(
        await actor(req),
        CreateUploadIntentSchema.parse({
          workspaceId: workspaceBody(req).workspaceId,
          fileName: req.file.originalname,
          contentType: req.file.mimetype || "application/octet-stream",
          bytes: req.file.size,
        }),
        req.file.buffer,
      )
    : await createUploadIntent(await actor(req), CreateUploadIntentSchema.parse(workspaceBody(req)));
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: req.file ? "File uploaded successfully." : "Upload intent created successfully.",
    data: result,
  });
});

const uploadFile = catchAsync(async (req: Request, res: Response) => {
  await uploadContent({
    actor: await actor(req),
    uploadId: param(req, "uploadId"),
    expiresAt: req.query.expiresAt,
    token: req.query.token,
    contentType: req.get("Content-Type"),
    body: req.body,
  });
  res.status(httpStatus.NO_CONTENT).end();
});

const download = catchAsync(async (req: Request, res: Response) => {
  const result = await getAttachmentDownload(await actor(req), param(req, "attachmentId"));
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Attachment download URL created successfully.",
    data: result,
  });
});

export const AttachmentController = { createUpload, uploadFile, download };
