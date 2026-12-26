import { CreateSavedReplySchema } from "./saved-reply.validation.js";
import { actor, workspaceBody } from "../shared/workspace-access.js";
import { z } from "zod";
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
  return z.uuid().parse(resolved);
}

const list = catchAsync(async (req: Request, res: Response) => {
  const workspaceId = z.uuid().parse(req.params.workspaceId);
  const result = await SavedReplyService.list(await actor(req), workspaceId, req.query);
  res.status(200).json({data:result.items,meta:{nextCursor:result.nextCursor}});
});

const create = catchAsync(async (req: Request, res: Response) => {
  const reply = await SavedReplyService.create(await actor(req), CreateSavedReplySchema.parse(workspaceBody(req)));
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Saved reply created successfully.",
    data: reply,
  });
});

const update = catchAsync(async (req: Request, res: Response) => {
  const reply = await SavedReplyService.update(await actor(req), param(req, "replyId"), req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Saved reply updated successfully.",
    data: reply,
  });
});

const remove = catchAsync(async (req: Request, res: Response) => {
  await SavedReplyService.remove(await actor(req), param(req, "replyId"));
  res.status(httpStatus.NO_CONTENT).end();
});

export const SavedReplyController = { list, create, update, remove };
