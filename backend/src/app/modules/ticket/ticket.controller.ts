import type { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { TicketService } from "./ticket.service.js";

function param(req: Request, name: string): string {
  const value = req.params[name];
  const resolved = Array.isArray(value) ? value[0] : value;
  if (!resolved) {
    throw new Error(`${name} is required.`);
  }
  return resolved;
}

const createTicket = catchAsync(async (req: Request, res: Response) => {
  const ticket = await TicketService.createTicket(req.user!, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Ticket created successfully",
    data: ticket,
  });
});

const listTickets = catchAsync(async (req: Request, res: Response) => {
  const workspaceId = param(req, "workspaceId");
  const result = await TicketService.listTickets(req.user!, workspaceId, req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Tickets retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getTicket = catchAsync(async (req: Request, res: Response) => {
  const workspaceId = param(req, "workspaceId");
  const ticketId = param(req, "ticketId");
  const ticket = await TicketService.getTicket(req.user!, workspaceId, ticketId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Ticket retrieved successfully",
    data: ticket,
  });
});

const updateTicketStatus = catchAsync(async (req: Request, res: Response) => {
  const workspaceId = param(req, "workspaceId");
  const ticketId = param(req, "ticketId");
  const ticket = await TicketService.updateTicketStatus(
    req.user!,
    workspaceId,
    ticketId,
    req.body.status,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Ticket status updated successfully",
    data: ticket,
  });
});

export const TicketController = {
  createTicket,
  listTickets,
  getTicket,
  updateTicketStatus,
};
