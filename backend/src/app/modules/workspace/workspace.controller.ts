import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { WorkspaceService } from "./workspace.service.js";

const create = catchAsync(async (req: Request, res: Response) => {
  const workspace = await WorkspaceService.create(req.user!, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Workspace created successfully.",
    data: workspace,
  });
});

export const WorkspaceController = { create };
