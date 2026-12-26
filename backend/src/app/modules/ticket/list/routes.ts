import { Router } from "express";
import { auth } from "../../../middleware/checkAuth.js";
import { catchAsync } from "../../../utils/catchAsync.js";
import { prisma } from "../../../lib/prisma.js";
import { listRequest } from "./validation.js";
import { listTickets } from "./service.js";

export const listTicketRouter = Router({ mergeParams: true });
listTicketRouter.get("/", auth(), catchAsync(async (req, res) => {
  const input = listRequest.parse({ workspaceId: req.params.workspaceId, query: req.query });
  res.status(200).json(await listTickets(prisma, req.user!.userId, input));
}));
