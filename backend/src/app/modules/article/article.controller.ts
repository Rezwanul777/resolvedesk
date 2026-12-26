import { CreateArticleSchema } from "./article.validation.js";
import { actor, workspaceBody } from "../shared/workspace-access.js";
import { z } from "zod";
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
  return z.uuid().parse(resolved);
}

const list = catchAsync(async (req: Request, res: Response) => {
  const workspaceId = z.uuid().parse(req.params.workspaceId);
  const result = await ArticleService.list(await actor(req), workspaceId, req.query);
  res.status(200).json({data:result.items,meta:{nextCursor:result.nextCursor}});
});

const getById = catchAsync(async (req: Request, res: Response) => {
  const article = await ArticleService.getById(await actor(req), param(req, "articleId"));
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Article retrieved successfully.",
    data: article,
  });
});

const create = catchAsync(async (req: Request, res: Response) => {
  const article = await ArticleService.create(await actor(req), CreateArticleSchema.parse(workspaceBody(req)));
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Draft article created successfully.",
    data: article,
  });
});

const createVersion = catchAsync(async (req: Request, res: Response) => {
  const version = await ArticleService.createVersion(await actor(req), param(req, "articleId"), req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Draft article version created successfully.",
    data: version,
  });
});

const updatePublication = catchAsync(async (req: Request, res: Response) => {
  const article = await ArticleService.updatePublication(await actor(req), param(req, "articleId"), req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Article publication updated successfully.",
    data: article,
  });
});

export const ArticleController = { list, getById, create, createVersion, updatePublication };
