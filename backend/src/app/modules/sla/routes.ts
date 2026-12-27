import { Router, type Request } from "express";
import { z } from "zod";
import { Priority, type Prisma } from "../../../generated/prisma/client.js";
import { auth } from "../../middleware/checkAuth.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { AppError } from "../../utils/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { readScope } from "../ticket/read-access.js";
import { slaStatus } from "./clock.js";

export const slaRouter = Router({mergeParams:true});
const id = z.uuid();
const minutes = z.int().positive().max(5256000);
export const policyInput = z.strictObject({
  replyMinutes:minutes, resolveMinutes:minutes, warnBeforeMinutes:minutes,
}).refine(p=>p.warnBeforeMinutes < Math.min(p.replyMinutes,p.resolveMinutes),
  {message:"Warning must precede both deadlines.",path:["warnBeforeMinutes"]});
const fields = {priority:true,replyMinutes:true,resolveMinutes:true,warnBeforeMinutes:true};
type Tx = Prisma.TransactionClient;
type Context = {tx:Tx; workspaceId:string; userId:string; req:Request};
function route(fn:(c:Context)=>Promise<unknown>, manager=false) {
  return catchAsync(async (req,res)=>{
    const workspaceId=id.parse(req.params.workspaceId), userId=req.user!.userId;
    const data=await prisma.$transaction(async tx=>{
      if (manager && !(await readScope(tx,workspaceId,userId,"staff")).manager)
        throw new AppError(403,"MANAGER_REQUIRED","Manager access required.");
      return fn({tx,workspaceId,userId,req});
    });
    res.json({data});
  });
}

slaRouter.get("/sla/policies",auth(),route(({tx,workspaceId})=>
  tx.sLAPolicy.findMany({where:{workspaceId},select:fields,orderBy:{priority:"asc"}}),true));

slaRouter.put("/sla/policies/:priority",auth(),route(({tx,workspaceId,req})=>{
  const priority=z.enum(Priority).parse(req.params.priority), data=policyInput.parse(req.body);
  return tx.sLAPolicy.upsert({where:{workspaceId_priority:{workspaceId,priority}},
    create:{workspaceId,priority,...data},update:data,select:fields});
},true));

slaRouter.put("/sla/escalation",auth(),route(async ({tx,workspaceId,req})=>{
  const {escalationMemberIds}=z.strictObject({escalationMemberIds:z.array(id).min(1).max(100)}).parse(req.body);
  await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id=${workspaceId}::uuid FOR UPDATE`;
  const count=await tx.member.count({where:{workspaceId,id:{in:escalationMemberIds},
    active:true,roles:{some:{role:"MANAGER"}}}});
  if (count!==escalationMemberIds.length)
    throw new AppError(400,"INVALID_ESCALATION","Use distinct active manager membership IDs from this workspace.");
  await tx.escalationRecipient.deleteMany({where:{workspaceId}});
  await tx.escalationRecipient.createMany({data:escalationMemberIds.map(memberId=>({workspaceId,memberId}))});
  return {escalationMemberIds};
},true));

slaRouter.get("/tickets/:ticketId/sla-targets",auth(),route(async ({tx,workspaceId,userId,req})=>{
  const {scope}=await readScope(tx,workspaceId,userId,"staff");
  const ticket=await tx.ticket.findFirst({where:{...scope,id:id.parse(req.params.ticketId)},
    select:{priority:true,slaTargets:{orderBy:{kind:"asc"},select:{kind:true,dueAt:true,warnAt:true,completedAt:true}}}});
  if (!ticket) throw new AppError(404,"TICKET_NOT_FOUND","Ticket unavailable.");
  const now=new Date();
  return ticket.slaTargets.map(t=>({...t,status:slaStatus(t,now),priority:ticket.priority}));
}));

// Filter before pagination and counting so a revoked team cannot leak private activity.
async function inbox({tx,workspaceId,userId}:Context):Promise<Prisma.NotificationWhereInput> {
  const member=await tx.member.findFirst({where:{workspaceId,userId,active:true},select:{id:true,roles:true}});
  if (!member) throw new AppError(404,"WORKSPACE_NOT_FOUND","Workspace unavailable.");
  const roles=new Set(member.roles.map(r=>r.role));
  const OR:Prisma.NotificationWhereInput[]=[];
  const publicTypes=["STAFF_REPLY","STATUS_CHANGE"] as const;
  if (roles.has("CUSTOMER")) OR.push({type:{in:[...publicTypes]},ticket:{requesterId:member.id}});
  if (roles.has("MANAGER") || roles.has("AGENT")) {
    const {scope}=await readScope(tx,workspaceId,userId,"staff");
    OR.push({type:{notIn:[...publicTypes]},ticket:scope});
  }
  return {workspaceId,memberId:member.id,OR};
}
const query=z.strictObject({unread:z.enum(["true","false"]).optional(),cursor:id.optional(),
  limit:z.string().regex(/^[1-9]\d{0,2}$/).transform(Number).pipe(z.int().max(100)).default(20)});
slaRouter.get("/notifications",auth(),route(async c=>{
  const {unread,cursor,limit}=query.parse(c.req.query);
  const where=await inbox(c);
  if (cursor && !await c.tx.notification.findFirst({where:{...where,id:cursor},select:{id:true}}))
    throw new AppError(400,"INVALID_CURSOR","Use a visible notification ID.");
  if (unread==="true") where.readAt=null;
  if (unread==="false") where.readAt={not:null};
  return c.tx.notification.findMany({where,take:limit,orderBy:[{createdAt:"desc"},{id:"desc"}],
    ...(cursor?{cursor:{id:cursor},skip:1}:{}),
    select:{id:true,ticketId:true,type:true,createdAt:true,readAt:true}});
}));
slaRouter.get("/notifications/unread-count",auth(),route(async c=>({
  count:await c.tx.notification.count({where:{...await inbox(c),readAt:null}})
})));
slaRouter.patch("/notifications/:id/read",auth(),route(async c=>{
  const where={...await inbox(c),id:id.parse(c.req.params.id)};
  await c.tx.notification.updateMany({where:{...where,readAt:null},data:{readAt:new Date()}});
  const row=await c.tx.notification.findFirst({where,select:{id:true,readAt:true}});
  if (!row) throw new AppError(404,"NOTIFICATION_NOT_FOUND","Notification unavailable.");
  return row;
}));
