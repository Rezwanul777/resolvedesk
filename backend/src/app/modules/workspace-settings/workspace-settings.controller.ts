import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { WorkspaceSettingsService } from "./workspace-settings.service.js";

function workspaceId(req: Request): string {
  const value = req.params.workspaceId;
  const id = Array.isArray(value) ? value[0] : value;
  if (!id) throw new Error("Workspace ID is required.");
  return id;
}

const getManagedWorkspaces = catchAsync(async (req: Request, res: Response) => {
  const data = await WorkspaceSettingsService.getManagedWorkspaces(req.user!);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Managed workspaces retrieved successfully.",
    data,
  });
});

const getMyWorkspaces = catchAsync(async (req: Request, res: Response) => {
  const data = await WorkspaceSettingsService.getMyWorkspaces(req.user!);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Your workspaces retrieved successfully.",
    data,
  });
});

const getSettings = catchAsync(async (req: Request, res: Response) => {
  const data = await WorkspaceSettingsService.getSettings(req.user!, workspaceId(req));
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Workspace settings retrieved successfully.",
    data,
  });
});

const updateSettings = catchAsync(async (req: Request, res: Response) => {
  const data = await WorkspaceSettingsService.updateSettings(req.user!, workspaceId(req), req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Workspace settings updated successfully.",
    data,
  });
});

export const WorkspaceSettingsController = {
  getMyWorkspaces,
  getManagedWorkspaces,
  getSettings,
  updateSettings,
};
