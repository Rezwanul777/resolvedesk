import { attachUploads } from "../../attachments/attachment.service.js";
import { createHash, randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "../../../../generated/prisma/client.js";
import { AppError } from "../../../utils/app-error.js";
import type { CreateRequest } from "./validation.js";

type Tx = Prisma.TransactionClient;

async function customer(tx: Tx, workspaceId: string, userId: string) {
  const member = await tx.member.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { id: true, active: true, roles: { select: { role: true } } },
  });
  if (!member?.active) throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace unavailable.");
  if (!member.roles.some(r => r.role === "CUSTOMER")) {
    throw new AppError(403, "CUSTOMER_REQUIRED", "Only workspace customers can open tickets.");
  }
  return member.id;
}

function replay(row: { requestHash: string; responseSnapshot: Prisma.JsonValue }, hash: string) {
  if (row.requestHash !== hash) {
    throw new AppError(409, "IDEMPOTENCY_CONFLICT", "This key belongs to a different request.");
  }
  if (!row.responseSnapshot) throw new AppError(409, "SUBMISSION_PENDING", "Retry this request later.");
  return row.responseSnapshot;
}

export async function createTicket(db: PrismaClient, userId: string, input: CreateRequest) {
  const { workspaceId, key, body } = input;
  const { categoryId, subject, description, requestedUrgency } = body;
  const requestHash = createHash("sha256")
    .update(JSON.stringify([categoryId, subject, description, requestedUrgency ?? null,...(body.attachmentUploadIds??[]).slice().sort()])).digest("hex");

  const lookup = (tx: Tx, requesterId: string) => tx.ticketSubmission.findUnique({
    where: { workspaceId_requesterId_key: { workspaceId, requesterId, key } },
    select: { requestHash: true, responseSnapshot: true },
  });

  try {
    return await db.$transaction(async tx => {
      const requesterId = await customer(tx, workspaceId, userId);
      const existing = await lookup(tx, requesterId);
      if (existing) return replay(existing, requestHash);

      const submission = await tx.ticketSubmission.create({
        data: { workspaceId, requesterId, key, requestHash },
      });
      const category = await tx.category.findUnique({
        where: { workspaceId_id: { workspaceId, id: categoryId } },
        select: { active: true, routeTeamId: true, workspace: { select: { defaultTeamId: true } } },
      });
      if (!category?.active) throw new AppError(404, "CATEGORY_NOT_FOUND", "Category unavailable.");
      const teamId = category.routeTeamId ?? category.workspace.defaultTeamId;
      if (!teamId || !await tx.team.findFirst({ where: { workspaceId, id: teamId, active: true } })) {
        throw new AppError(409, "ROUTING_UNAVAILABLE", "An active support team is required.");
      }
      const policy = await tx.sLAPolicy.findUnique({
        where: { workspaceId_priority: { workspaceId, priority: "MEDIUM" } },
      });
      if (!policy || policy.warnBeforeMinutes <= 0 ||
          policy.warnBeforeMinutes >= Math.min(policy.replyMinutes, policy.resolveMinutes)) {
        throw new AppError(409, "SLA_UNAVAILABLE", "Configure a valid MEDIUM policy first.");
      }
      const workspace = await tx.workspace.update({
        where: { id: workspaceId }, data: { ticketCounter: { increment: 1 } },
        select: { slug: true, ticketCounter: true },
      });
      const prefix = workspace.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");
      const ref = (prefix || "TICKET") + "-" + String(workspace.ticketCounter).padStart(5, "0");
      const ticket = await tx.ticket.create({
        data: { workspaceId, ref, requesterId, categoryId, teamId, subject, requestedUrgency,
          status: "OPEN", priority: "MEDIUM" },
        select: { id: true, ref: true, subject: true, status: true, priority: true, version: true,
          requestedUrgency: true, categoryId: true, createdAt: true, lastActivityAt: true },
      });
      const link = { workspaceId, ticketId: ticket.id };
      const initial = await tx.message.create({ data: { ...link, authorId: requesterId, body: description,
        visibility: "PUBLIC", isInitial: true, clientMessageId: randomUUID() } });
      if(body.attachmentUploadIds?.length) await attachUploads(tx,{
        workspaceId,memberId:requesterId,messageId:initial.id,uploadIds:body.attachmentUploadIds,
      });
      await tx.activity.create({ data: { ...link, actorMemberId: requesterId, action: "TICKET_CREATED",
        visibility: "PUBLIC", newValue: { status: "OPEN" } } });
      const targets = [
        ["FIRST_REPLY", policy.replyMinutes], ["RESOLUTION", policy.resolveMinutes],
      ] as const;
      await tx.sLATarget.createMany({ data: targets.map(([kind, minutes]) => {
        const dueAt = new Date(ticket.createdAt.getTime() + minutes * 60000);
        return { ...link, policyId: policy.id, kind, dueAt,
          warnAt: new Date(dueAt.getTime() - policy.warnBeforeMinutes * 60000) };
      }) });
      const snapshot = { ...ticket,
        slaTargets: targets.map(([kind, minutes]) => ({
          kind, dueAt: new Date(ticket.createdAt.getTime() + minutes * 60000).toISOString(),
        })), createdAt: ticket.createdAt.toISOString(),
        lastActivityAt: ticket.lastActivityAt.toISOString() };
      await tx.ticketSubmission.update({ where: { id: submission.id },
        data: { ticketId: ticket.id, responseSnapshot: snapshot } });
      return snapshot;
    }, { timeout: 15000 });
  } catch (err) {
    // After a concurrent unique-key failure PostgreSQL needs a fresh transaction.
    if (err && typeof err === "object" && "code" in err && err.code === "P2002") {
      const row = await db.$transaction(async tx => lookup(tx, await customer(tx, workspaceId, userId)));
      if (row) return replay(row, requestHash);
    }
    throw err;
  }
}
