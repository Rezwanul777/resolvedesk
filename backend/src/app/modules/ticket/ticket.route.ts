import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { validedRequest } from "../../middleware/validedRequest.js";
import { Role } from "../../../generated/prisma/enums.js";
import { TicketController } from "./ticket.controller.js";
import {
  CreateFeedbackSchema,
  CreateMessageSchema,
  CreateTicketSchema,
  ReopenTicketSchema,
  UpdateTicketStatusSchema,
} from "./ticket.validation.js";

const router = Router();

router.post(
  "/",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  validedRequest(CreateTicketSchema),
  TicketController.createTicket,
);

router.get(
  "/workspace/:workspaceId",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  TicketController.listTickets,
);

router.get(
  "/workspace/:workspaceId/:ticketId",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  TicketController.getTicket,
);

router.post(
  "/workspace/:workspaceId/:ticketId/reopen",
  auth(Role.CUSTOMER),
  validedRequest(ReopenTicketSchema),
  TicketController.reopenTicket,
);

router.patch(
  "/workspace/:workspaceId/:ticketId/status",
  auth(Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  validedRequest(UpdateTicketStatusSchema),
  TicketController.updateTicketStatus,
);

router.post(
  "/workspace/:workspaceId/:ticketId/messages",
  auth(Role.CUSTOMER, Role.AGENT, Role.MANAGER, Role.WORKSPACE_ADMIN, Role.ADMIN),
  validedRequest(CreateMessageSchema),
  TicketController.createMessage,
);

router.post(
  "/:ticketId/feedback",
  auth(Role.CUSTOMER),
  validedRequest(CreateFeedbackSchema),
  TicketController.createFeedback,
);

export const TicketRoutes = router;
