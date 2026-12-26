import {Router,type Request} from "express";
import {z} from "zod";
import {auth} from "../../middleware/checkAuth.js";
import {catchAsync} from "../../utils/catchAsync.js";
import {prisma} from "../../lib/prisma.js";
import {answer} from "./provider.js";
import {access,candidates,eligible,enabled,fail,ids,kind,visibleMatches,type Context,type Tx} from "./access.js";

export const aiRouter=Router({mergeParams:true});
const root="/tickets/:ticketId";
const workspace=(req:Request)=>ids.parse(req.params.workspaceId);
async function transaction<T>(fn:(tx:Tx)=>Promise<T>):Promise<T>{
 for(let attempt=0;;attempt++){
  try{return await prisma.$transaction(fn,{isolationLevel:"Serializable"})}
  catch(e){
   if(!["P2034","P2002"].includes((e as {code?:string}).code??""))throw e;
   if(attempt>=2)throw fail("CONCURRENT_UPDATE");
  }
 }
}
function handle(fn:(c:Context,r:Request)=>Promise<unknown>,status=200){
 return catchAsync(async(req,res)=>{
  const data=await transaction(async tx=>fn(await access(tx,workspace(req),req.user!.userId,ids.parse(req.params.ticketId)),req));
  if(status===204){res.status(204).end();return}
  res.status(status===201&&!(data as {created:boolean}).created?200:status).json({data});
 });
}
aiRouter.patch("/settings/ai",auth(),catchAsync(async(req,res)=>{
 const workspaceId=workspace(req),{enabled:on}=z.strictObject({enabled:z.boolean()}).parse(req.body);
 await transaction(async tx=>{
  const admin=await tx.member.findFirst({where:{workspaceId,userId:req.user!.userId,active:true,roles:{some:{role:"WORKSPACE_ADMIN"}}}});
  if(!admin)throw fail("WORKSPACE_ADMIN_REQUIRED",403);
  await tx.aISetting.upsert({where:{workspaceId},create:{workspaceId,enabled:on},update:{enabled:on}});
  if(!on){
   await tx.aIJob.updateMany({where:{workspaceId,status:{in:["QUEUED","RUNNING"]}},data:{status:"FAILED",errorCode:"AI_DISABLED"}});
   await tx.aIReview.updateMany({where:{workspaceId,status:"PENDING"},data:{status:"STALE"}});
  }
 });
 res.json({data:{enabled:on}});
}));
aiRouter.post(root+"/suggestions",auth(),handle(async(c,r)=>{
 const {workspaceId,ticketId,memberId:requestedBy,tx}=c;
 await enabled(tx,workspaceId);
 const {type}=z.strictObject({type:kind}).parse(r.body);
 const key=z.string().trim().min(1).max(160).parse(r.get("Idempotency-Key"));
 const old=await tx.aIJob.findUnique({where:{workspaceId_requestedBy_key:{workspaceId,requestedBy,key}}});
 if(old&&(old.ticketId!==ticketId||old.type!==type))throw fail("IDEMPOTENCY_CONFLICT");
 if(!old)eligible(c,type);
 const job=old??await tx.aIJob.create({data:{workspaceId,ticketId,requestedBy,key,type,sourceTicketVersion:c.ticket.version}});
 return {jobId:job.id,status:job.status};
},202));
aiRouter.get(root+"/suggestion-jobs/:jobId",auth(),handle(async(c,r)=>{
 const job=await c.tx.aIJob.findFirst({where:{workspaceId:c.workspaceId,ticketId:c.ticketId,id:ids.parse(r.params.jobId),requestedBy:c.memberId}});
 if(!job)throw fail("JOB_NOT_FOUND",404);
 return {jobId:job.id,status:job.status,suggestionId:job.suggestionId,errorCode:job.errorCode,attempts:job.attempts};
}));
aiRouter.get(root+"/suggestions",auth(),handle(async(c,r)=>{
 await enabled(c.tx,c.workspaceId);
 const {type,status,cursor}=z.object({type:kind.optional(),status:z.enum(["PENDING","STALE","ACCEPTED","OVERRIDDEN","DISMISSED"]).optional(),cursor:ids.optional()}).parse(r.query);
 const base={workspaceId:c.workspaceId,ticketId:c.ticketId,type};
 const v=c.ticket.version;
 const filter=status==="STALE"?{OR:[{status:"STALE"},{status:"PENDING",sourceTicketVersion:{not:v}}]}:
 status==="PENDING"?{status,sourceTicketVersion:v}:{status};
 const where={...base,...filter};
 if(cursor&&!await c.tx.aIReview.findFirst({where:{...where,id:cursor}}))throw fail("INVALID_CURSOR",400);
 const rows=await c.tx.aIReview.findMany({where,orderBy:[{createdAt:"desc"},{id:"desc"}],take:11,...(cursor?{cursor:{id:cursor},skip:1}:{})});
 const items=[];
 for(const row of rows.slice(0,10)){
  const state=row.status==="PENDING"&&row.sourceTicketVersion!==v?"STALE":row.status;
  const list=row.type==="DUPLICATE_DETECTION"?await visibleMatches(c,row.result):null;
  items.push({...row,status:state,result:list?{kind:list.length?"MATCHES":"NO_MATCH",candidates:list}:row.result});
 }
 return {items,nextCursor:rows.length>10?rows[9]!.id:null};
}));
async function pending(c:Context,id:string){
 await enabled(c.tx,c.workspaceId);
 const review=await c.tx.aIReview.findFirst({where:{workspaceId:c.workspaceId,ticketId:c.ticketId,id}});
 if(!review)throw fail("REVIEW_NOT_FOUND",404);
 if(review.status!=="PENDING"||review.sourceTicketVersion!==c.ticket.version)throw fail("SUGGESTION_STALE");
 eligible(c,review.type);
 return review;
}
aiRouter.patch(root+"/suggestions/:sid",auth(),handle(async(c,r)=>{
 const {tx,workspaceId,ticketId,ticket,memberId}=c;
 const {action,expectedVersion,categoryId}=z.strictObject({action:z.enum(["accept","override","dismiss"]),expectedVersion:z.int().positive(),categoryId:ids.optional()}).parse(r.body);
 const review=await pending(c,ids.parse(r.params.sid));
 if(expectedVersion!==ticket.version)throw fail("SUGGESTION_STALE");
 if((action==="override")!==!!categoryId)throw fail("INVALID_ACTION",400);
 const audit={reviewedBy:memberId,reviewedAt:new Date()};
 if(action==="dismiss")return tx.aIReview.update({where:{id:review.id},data:{...audit,status:"DISMISSED"},omit:{result:true}});
 if(review.type!=="CATEGORY_CLASSIFICATION")throw fail("USE_DUPLICATE_LINK",400);
 const suggestion=answer.parse(review.result);
 const id=categoryId??(suggestion.kind==="SUGGESTED"?suggestion.categoryId:null);
 if(!id)throw fail("OVERRIDE_REQUIRED",400);
 const category=await tx.category.findFirst({where:{workspaceId,id,active:true},include:{workspace:{select:{defaultTeamId:true}}}});
 if(!category)throw fail("CATEGORY_UNAVAILABLE");
 let teamId=ticket.teamId;
 if(!ticket.ownerId){
  const next=category.routeTeamId??category.workspace.defaultTeamId;
  if(!next||!await tx.team.findFirst({where:{workspaceId,id:next,active:true}}))throw fail("ROUTING_UNAVAILABLE");
  teamId=next;
 }
 const changed=await tx.ticket.updateMany({where:{...c.scope,id:ticketId,version:expectedVersion},data:{categoryId:id,teamId,version:{increment:1},lastActivityAt:new Date()}});
 if(!changed.count)throw fail("SUGGESTION_STALE");
 await tx.activity.create({data:{workspaceId,ticketId,actorMemberId:memberId,action:"CATEGORY_CHANGED",oldValue:{categoryId:ticket.categoryId,teamId:ticket.teamId},newValue:{categoryId:id,teamId}}});
 const updated=await tx.aIReview.update({where:{id:review.id},data:{...audit,status:action==="accept"?"ACCEPTED":"OVERRIDDEN",oldCategoryId:ticket.categoryId,newCategoryId:id}});
 return {review:updated,ticket:{id:ticketId,version:expectedVersion+1,categoryId:id,teamId}};
}));
aiRouter.get(root+"/duplicates",auth(),handle(async c=>{
 const {ticketId,workspaceId,tx}=c;
 const links=await tx.duplicateLink.findMany({where:{workspaceId,OR:[{ticketLowId:ticketId},{ticketHighId:ticketId}]}});
 const other=(l:typeof links[number])=>l.ticketLowId===ticketId?l.ticketHighId:l.ticketLowId;
 const tickets=await tx.ticket.findMany({where:{...c.scope,id:{in:links.map(other)}},select:{id:true,ref:true,status:true,requesterId:true}});
 return links.flatMap(l=>{
  const t=tickets.find(t=>t.id===other(l)&&t.requesterId===c.ticket.requesterId);
  return t?[{id:l.id,ticketId:t.id,ref:t.ref,status:t.status}]:[];
 });
}));
aiRouter.post(root+"/duplicates",auth(),handle(async(c,r)=>{
 const {ticketId,workspaceId,tx,memberId}=c;
 const {otherTicketId,suggestionId}=z.strictObject({otherTicketId:ids,suggestionId:ids.optional()}).parse(r.body);
 if(otherTicketId===ticketId)throw fail("SELF_LINK",400);
 eligible(c,"DUPLICATE_DETECTION");
 if(!(await candidates(c,[otherTicketId])).length)throw fail("CANDIDATE_UNAVAILABLE",404);
 const [a,b]=[ticketId,otherTicketId].sort();
 const pair={workspaceId,ticketLowId:a!,ticketHighId:b!};
 const old=await tx.duplicateLink.findFirst({where:pair});
 if(suggestionId){
  const review=await pending(c,suggestionId);
  if(review.type!=="DUPLICATE_DETECTION"||!(await visibleMatches(c,review.result)).some(t=>t.ticketId===otherTicketId))throw fail("SUGGESTION_STALE");
  await tx.aIReview.update({where:{id:suggestionId},data:{status:"ACCEPTED",reviewedBy:memberId,reviewedAt:new Date()}});
 }
 if(old)return {id:old.id,created:false};
 const link=await tx.duplicateLink.create({data:{...pair,linkedBy:memberId}});
 await tx.activity.create({data:{workspaceId,ticketId,actorMemberId:memberId,action:"DUPLICATE_LINKED",newValue:{otherTicketId}}});
 return {id:link.id,created:true};
},201));
aiRouter.delete(root+"/duplicates/:linkId",auth(),handle(async(c,r)=>{
 const {ticketId,workspaceId,tx}=c;
 const link=await tx.duplicateLink.findFirst({where:{workspaceId,id:ids.parse(r.params.linkId),OR:[{ticketLowId:ticketId},{ticketHighId:ticketId}]}});
 if(!link)throw fail("LINK_NOT_FOUND",404);
 const otherTicketId=link.ticketLowId===ticketId?link.ticketHighId:link.ticketLowId;
 if(!await tx.ticket.findFirst({where:{...c.scope,id:otherTicketId}}))throw fail("LINK_NOT_FOUND",404);
 await tx.duplicateLink.delete({where:{id:link.id}});
 await tx.activity.create({data:{workspaceId,ticketId,actorMemberId:c.memberId,action:"DUPLICATE_UNLINKED",oldValue:{otherTicketId}}});
},204));
