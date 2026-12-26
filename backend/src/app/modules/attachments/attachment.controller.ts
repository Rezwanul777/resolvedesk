import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import {
  createUploadIntent,
  getAttachmentDownload,
  listCustomerAttachments,
  uploadContent,
} from "./attachment.service.js";

function param(req: Request, name: string): string {
  const value = req.params[name];
  const resolved = Array.isArray(value) ? value[0] : value;
  if (!resolved) throw new Error(`${name} is required.`);
  return resolved;
}

const createIntent = catchAsync(async (req: Request, res: Response) => {
  const result = await createUploadIntent(req.user!, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Upload intent created successfully.",
    data: result,
  });
});

const uploadFile = catchAsync(async (req: Request, res: Response) => {
  await uploadContent({
    uploadId: param(req, "uploadId"),
    expiresAt: req.query.expiresAt,
    token: req.query.token,
    contentType: req.get("Content-Type"),
    body: req.body,
  });
  res.status(httpStatus.NO_CONTENT).end();
});

const download = catchAsync(async (req: Request, res: Response) => {
  const result = await getAttachmentDownload(req.user!, param(req, "attachmentId"));
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Attachment download URL created successfully.",
    data: result,
  });
});

const listWorkspace = catchAsync(async (req: Request, res: Response) => {
  const result = await listCustomerAttachments(req.user!, param(req, "workspaceId"), req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Attachments retrieved successfully.",
    data: result.data,
    meta: result.meta,
  });
});

export const AttachmentController = { createIntent, uploadFile, download, listWorkspace };
