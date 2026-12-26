import { sendRequest, sendMessage } from "./send.js";
import { Router } from "express";
import { auth } from "../../../middleware/checkAuth.js";
import { catchAsync } from "../../../utils/catchAsync.js";
import { prisma } from "../../../lib/prisma.js";
import { messageRequest, listMessages } from "./service.js";

export const messageRouter = Router({ mergeParams: true });
messageRouter.get("/:ticketId/messages", auth(), catchAsync(async (req, res) => {
  const input = messageRequest.parse({ ...req.params, query: req.query });
  res.status(200).json(await listMessages(prisma, req.user!.userId, input));
}));

messageRouter.post("/:ticketId/messages", auth(), catchAsync(async (req, res) => {
  const input = sendRequest.parse({ ...req.params, query: req.query, body: req.body });
  const data = await sendMessage(prisma, req.user!.userId, input);
  res.status(201).json({ data });
}));
