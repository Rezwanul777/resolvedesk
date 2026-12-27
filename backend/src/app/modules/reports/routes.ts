import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { prisma } from "../../lib/prisma.js";
import { reportRequest, summary } from "./service.js";

export const reportRouter = Router({ mergeParams: true });
reportRouter.get("/summary", auth(), catchAsync(async (req, res) => {
  const input = reportRequest.parse({ ...req.params, query: req.query });
  res.status(200).json(await summary(prisma, req.user!.userId, input));
}));
