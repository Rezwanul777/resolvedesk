import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/app-error.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { SavedReplyService } from "./saved-reply.service.js";

function param(req: Request, name: string): string {
  const value = req.params[name];
  const resolved = Array.isArray(value) ? value[0] : value;
  if (!resolved) throw new Error(`${name} is required.`);
  return resolved;
}

function queryString(req: Request, name: string): string | undefined {
  const value = req.query[name];
  return typeof value === "string" ? value : undefined;
}

const list = catchAsync(async (req: Request, res: Response) => {
  const workspaceId = queryString(req, "workspaceId");
  if (!workspaceId) {
    throw new AppError(400, "WORKSPACE_REQUIRED", "workspaceId is required.");
  }
  const result = await SavedReplyService.list(req.user!, workspaceId, req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Saved replies retrieved successfully.",
    data: result,
  });
});

const create = catchAsync(async (req: Request, res: Response) => {
  const reply = await SavedReplyService.create(req.user!, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Saved reply created successfully.",
    data: reply,
  });
});

const update = catchAsync(async (req: Request, res: Response) => {
  const reply = await SavedReplyService.update(req.user!, param(req, "replyId"), req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Saved reply updated successfully.",
    data: reply,
  });
});

const remove = catchAsync(async (req: Request, res: Response) => {
  await SavedReplyService.remove(req.user!, param(req, "replyId"));
  res.status(httpStatus.NO_CONTENT).end();
});

export const SavedReplyController = { list, create, update, remove };
