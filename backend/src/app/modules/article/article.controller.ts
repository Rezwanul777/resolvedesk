import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/app-error.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ArticleService } from "./article.service.js";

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
  const result = await ArticleService.list(req.user!, workspaceId, req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Articles retrieved successfully.",
    data: result,
  });
});

const getById = catchAsync(async (req: Request, res: Response) => {
  const article = await ArticleService.getById(req.user!, param(req, "articleId"));
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Article retrieved successfully.",
    data: article,
  });
});

const create = catchAsync(async (req: Request, res: Response) => {
  const article = await ArticleService.create(req.user!, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Draft article created successfully.",
    data: article,
  });
});

const createVersion = catchAsync(async (req: Request, res: Response) => {
  const version = await ArticleService.createVersion(req.user!, param(req, "articleId"), req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Draft article version created successfully.",
    data: version,
  });
});

const updatePublication = catchAsync(async (req: Request, res: Response) => {
  const article = await ArticleService.updatePublication(req.user!, param(req, "articleId"), req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Article publication updated successfully.",
    data: article,
  });
});

export const ArticleController = { list, getById, create, createVersion, updatePublication };
