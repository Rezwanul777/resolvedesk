import { Router } from "express";
import { auth } from "../../../middleware/checkAuth.js";
import { catchAsync } from "../../../utils/catchAsync.js";
import { prisma } from "../../../lib/prisma.js";
import { updateRequest, updateTicket } from "./service.js";

export const updateTicketRouter = Router({ mergeParams: true });
updateTicketRouter.patch("/:ticketId", auth(), catchAsync(async (req, res) => {
  const input = updateRequest.parse({ ...req.params, body: req.body });
  res.status(200).json({ data: await updateTicket(prisma, req.user!.userId, input) });
}));
