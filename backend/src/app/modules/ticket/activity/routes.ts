import { Router } from "express";
import { auth } from "../../../middleware/checkAuth.js";
import { catchAsync } from "../../../utils/catchAsync.js";
import { prisma } from "../../../lib/prisma.js";
import { activityRequest, listActivity } from "./service.js";

export const activityRouter = Router({ mergeParams: true });
activityRouter.get("/:ticketId/activity", auth(), catchAsync(async (req, res) => {
  const input = activityRequest.parse({ ...req.params, query: req.query });
  res.status(200).json(await listActivity(prisma, req.user!.userId, input));
}));
