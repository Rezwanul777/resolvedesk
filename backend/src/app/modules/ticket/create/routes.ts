import { Router } from "express";
import { auth } from "../../../middleware/checkAuth.js";
import { catchAsync } from "../../../utils/catchAsync.js";
import { prisma } from "../../../lib/prisma.js";
import { createRequest } from "./validation.js";
import { createTicket } from "./service.js";

export const createTicketRouter = Router({ mergeParams: true });
createTicketRouter.post("/", auth(), catchAsync(async (req, res) => {
  const input = createRequest.parse({
    workspaceId: req.params.workspaceId,
    key: req.get("Idempotency-Key"),
    body: req.body,
  });
  const data = await createTicket(prisma, req.user!.userId, input);
  res.status(201).json({ data });
}));
