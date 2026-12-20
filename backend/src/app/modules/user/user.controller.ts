import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import { userService } from "./user.service.js";

const uploadProfileImage = catchAsync(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    throw new Error("No file provided.");
  }

  const userId = req.user?.userId;
  if (!userId) {
    throw new Error("Authenticated user information is missing.");
  }

  const result = await userService.uploadProfileImage(file.buffer, userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Profile image updated successfully.",
    data: result,
  });
})

export const UserController = {
    uploadProfileImage
}