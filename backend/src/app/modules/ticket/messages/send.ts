import { attachUploads } from "../../attachments/attachment.service.js";
import { AttachmentUploadIdsSchema } from "../../attachments/attachment.validation.js";
import { publish } from "../../../realtime/events.js";
import { z } from "zod";
import type { PrismaClient } from "../../../../generated/prisma/client.js";
import { AppError } from "../../../utils/app-error.js";
import { readScope } from "../read-access.js";

export const sendRequest = z.object({
  workspaceId: z.uuid(),
  ticketId: z.uuid(),
  query: z.strictObject({ view: z.enum(["customer","staff"]).optional() }),
  body: z.strictObject({
    body: z.string().trim().min(1).max(5000),
    visibility: z.enum(["PUBLIC","INTERNAL"]),
    clientMessageId: z.string().trim().min(1).max(128),
    requestReopen: z.boolean().default(false),
    attachmentUploadIds: AttachmentUploadIdsSchema.optional(),
    mentionMemberIds: z.array(z.uuid()).max(20).refine(ids=>new Set(ids).size===ids.length).optional(),
  }).refine(p=>!p.mentionMemberIds?.length || p.visibility==="INTERNAL","Mentions require an internal note."),
});

const fields = {
  id: true, ticketId: true, body: true, visibility: true, clientMessageId: true,
  requestReopen: true, createdAt: true, isInitial: true,
} as const;

export async function sendMessage(db: PrismaClient, userId: string, input: z.infer<typeof sendRequest>) {
  const { workspaceId, ticketId, query, body: payload } = input;
  const { body, visibility, clientMessageId, requestReopen } = payload;
  const {attachmentUploadIds=[],mentionMemberIds=[],...content}=payload;
  const result = await db.$transaction(async tx => {
    const { scope, memberId, manager, customerView } = await readScope(tx,workspaceId,userId,query.view);
    if (customerView && visibility !== "PUBLIC") {
      throw new AppError(403,"INTERNAL_NOTE_FORBIDDEN","Customers can only send public replies.");
    }

    // Serialize writes with PATCH and re-read the scoped ticket after waiting.
    const locked = await tx.$queryRaw<{id:string}[]>`
      SELECT "id" FROM "Ticket" WHERE "workspaceId" = ${workspaceId}::uuid
      AND "id" = ${ticketId}::uuid FOR UPDATE`;
    const ticket = locked.length && await tx.ticket.findFirst({
      where: { ...scope, id: ticketId },
      select: { teamId:true, status:true, owner:{select:{memberId:true,active:true}} },
    });
    if (!ticket) throw new AppError(404,"TICKET_NOT_FOUND","Ticket unavailable.");
    if (!customerView && !manager && (!ticket.owner?.active || ticket.owner.memberId !== memberId)) {
      throw new AppError(403,"MESSAGE_FORBIDDEN","Only the assigned agent or a manager can respond as staff.");
    }
    const link = { workspaceId, ticketId };
    const saved = await tx.message.findFirst({
      where: { ...link, authorId:memberId, clientMessageId }, select:{...fields,attachments:{select:{id:true}},mentions:{select:{memberId:true}}},
    });
    if (saved) {
      const {attachments=[],mentions=[],...original}=saved;
      const same=(a:string[],b:string[])=>a.length===b.length && a.every(id=>b.includes(id));
      if (!same(attachmentUploadIds,attachments.map(x=>x.id)) ||
          !same(mentionMemberIds,mentions.map(x=>x.memberId)) || saved.isInitial || saved.body !== body || saved.visibility !== visibility ||
          saved.requestReopen !== requestReopen) {
        throw new AppError(409,"MESSAGE_ID_CONFLICT","This clientMessageId has different content.");
      }
      return {message:original, change:null, notifications:[]};
    }
    if (ticket.status === "CLOSED") throw new AppError(409,"TICKET_CLOSED","Closed tickets are read-only.");
    if (requestReopen && (!customerView || ticket.status !== "RESOLVED")) {
      throw new AppError(409,"INVALID_REOPEN","Only the requester can reopen a resolved ticket.");
    }
    const resume = customerView && (ticket.status === "WAITING_FOR_CUSTOMER" || requestReopen);
    if(mentionMemberIds.length){
      const eligible=await tx.member.count({where:{
        workspaceId,id:{in:mentionMemberIds},active:true,user:{status:"ACTIVE",isDeleted:false},
        OR:[{roles:{some:{role:"MANAGER"}}},
          {roles:{some:{role:"AGENT"}},teamMemberships:{some:{workspaceId,teamId:ticket.teamId,active:true,team:{active:true}}}}]
      }});
      if(eligible!==mentionMemberIds.length) throw new AppError(403,"MENTION_RECIPIENT_INVALID","Mention only eligible staff.");
    }
    const message = await tx.message.create({
      data: { ...link, ...content, authorId:memberId, createdAt:new Date() }, select:fields,
    });
    if(attachmentUploadIds.length) await attachUploads(tx,{workspaceId,memberId,messageId:message.id,uploadIds:attachmentUploadIds});
    const notifications=[];
    for(const recipient of mentionMemberIds){
      const mention=await tx.mention.create({data:{workspaceId,messageId:message.id,memberId:recipient}});
      notifications.push(await tx.notification.create({data:{workspaceId,memberId:recipient,ticketId,mentionId:mention.id,dedupeKey:"mention:"+mention.id}}));
    }
    const changed = await tx.ticket.update({
      select: {version:true,status:true},
      where: { workspaceId_id:{workspaceId,id:ticketId} },
      data: { version:{increment:1}, lastActivityAt:message.createdAt,
        ...(resume ? {status:"IN_PROGRESS" as const} : {}) },
    });
    if (!customerView && visibility === "PUBLIC") {
      await tx.sLATarget.updateMany({
        where: { ...link, kind:"FIRST_REPLY", completedAt:null },
        data: { completedAt:message.createdAt },
      });
    }
    await tx.activity.create({data:{
      ...link, actorMemberId:memberId, visibility:"INTERNAL",
      action:visibility === "INTERNAL" ? "NOTE_ADDED" : "MESSAGE_SENT",
      newValue:{messageId:message.id},
    }});
    if (resume) await tx.activity.create({data:{
      ...link, actorMemberId:memberId, visibility:"PUBLIC", action:"STATUS_CHANGED",
      oldValue:{status:ticket.status}, newValue:{status:"IN_PROGRESS"},
    }});
    return {message, notifications, change:{version:changed.version, status:changed.status, publicChange:visibility==="PUBLIC"}};
  }, { isolationLevel:"ReadCommitted", timeout:15000 });
  if (result.change) publish(db,{kind:"message",workspaceId,ticketId,
    messageId:result.message.id,...result.change});
  for(const item of result.notifications) publish(db,{kind:"notification",workspaceId,ticketId,
    recipientMemberId:item.memberId,id:item.id,type:item.type,createdAt:item.createdAt});
  return result.message;
}
