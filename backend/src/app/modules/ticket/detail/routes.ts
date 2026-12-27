import { Router } from "express";
import { auth } from "../../../middleware/checkAuth.js";
import { catchAsync } from "../../../utils/catchAsync.js";
import { prisma } from "../../../lib/prisma.js";
import { detailRequest, ticketDetail } from "./service.js";

export const detailTicketRouter = Router({ mergeParams: true });
detailTicketRouter.get("/:ticketId", auth(), catchAsync(async (req, res) => {
  const input = detailRequest.parse({ ...req.params, query: req.query });
  const data = await ticketDetail(prisma, req.user!.userId, input);
  res.status(200).json({ data });
}));
