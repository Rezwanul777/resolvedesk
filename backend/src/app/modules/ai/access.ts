import {z} from "zod";
import type { Prisma } from "../../../generated/prisma/client.js";
import {readScope} from "../ticket/read-access.js";
import {AppError} from "../../utils/app-error.js";
import {conflict} from "./provider.js";

export type Tx=Prisma.TransactionClient;
export const fail=(code:string,status=409)=>new AppError(status,code,code.replaceAll("_"," "));
export const ids=z.uuid().transform(v=>v.toLowerCase());
export const active=["OPEN","IN_PROGRESS","WAITING_FOR_CUSTOMER"];
export const kind=z.enum(["CATEGORY_CLASSIFICATION","DUPLICATE_DETECTION"]);
export const matches=z.strictObject({kind:z.enum(["MATCHES","NO_MATCH"]),candidates:z.array(z.object({
 ticketId:ids,version:z.int(),reason:z.string()
})).max(3)});
const include={category:{select:{name:true}},messages:{where:{isInitial:true,visibility:"PUBLIC" as const},select:{body:true},take:1}};
export const textOf=(t:{subject:string;messages:{body:string}[]})=>t.subject+"\n"+(t.messages[0]?.body??"");
export async function enabled(tx:Tx,workspaceId:string){
 if(!(await tx.aISetting.findUnique({where:{workspaceId}}))?.enabled)throw fail("AI_DISABLED",403);
}
export async function access(tx:Tx,workspaceId:string,userId:string,ticketId:string){
 const {scope,memberId}=await readScope(tx,workspaceId,userId,"staff");
 const ticket=await tx.ticket.findFirst({where:{...scope,id:ticketId},include});
 if(!ticket)throw fail("TICKET_NOT_FOUND",404);
 return {workspaceId,scope,memberId,ticketId,ticket,tx};
}
export type Context=Awaited<ReturnType<typeof access>>;
export function eligible(c:Context,type:string){
 if(!active.includes(c.ticket.status)||type==="CATEGORY_CLASSIFICATION"&&c.ticket.category.name!=="Other")
   throw fail("INELIGIBLE_TICKET");
}
export async function candidates(c:Context,requested?:string[]){
 const rows=await c.tx.ticket.findMany({where:{...c.scope,requesterId:c.ticket.requesterId,
  status:{in:["OPEN","IN_PROGRESS","WAITING_FOR_CUSTOMER"]},id:{not:c.ticketId,in:requested},
  ...(!requested?{createdAt:{lt:c.ticket.createdAt}}:{})},include,orderBy:[{createdAt:"desc"},{id:"desc"}],take:30});
 return rows.filter(t=>!conflict(textOf(c.ticket),textOf(t)));
}
export async function visibleMatches(c:Context,data:unknown){
 const m=matches.parse(data);
 const rows=await candidates(c,m.candidates.map(t=>t.ticketId));
 return m.candidates.flatMap(a=>{
  const t=rows.find(r=>r.id===a.ticketId&&r.version===a.version);
  return t?[{...a,ref:t.ref,status:t.status}]:[];
 });
}
