import {prisma as db} from "../../lib/prisma.js";
import {AppError} from "../../utils/app-error.js";
import {access,enabled,eligible,fail,textOf,candidates,visibleMatches,type Tx} from "./access.js";
import {ProviderFailure,classify,embed,mode,model,cosine,orders} from "./provider.js";
import type {AIJob} from "../../../generated/prisma/client.js";

async function current(tx:Tx,j:AIJob){
 const {workspaceId,ticketId,requestedBy}=j;
 if(mode()==="gemini" && process.env.AI_DEMO_WORKSPACE_ID!==workspaceId)
  throw fail("DEMO_WORKSPACE_REQUIRED");
 await enabled(tx,workspaceId);
 const m=await tx.member.findFirst({where:{workspaceId,id:requestedBy,active:true,user:{status:"ACTIVE",isDeleted:false}}});
 if(!m)throw fail("ACCESS_REVOKED");
 const c=await access(tx,workspaceId,m.userId,ticketId);
 if(c.ticket.version!==j.sourceTicketVersion)throw fail("SUGGESTION_STALE");
 eligible(c,j.type);
 return c;
}
async function embedding(j:AIJob,t:{id:string;version:number;subject:string;messages:{body:string}[]}){
 const data={workspaceId:j.workspaceId,ticketId:t.id,sourceVersion:t.version,model:model()};
 const cached=await db.embedding.findFirst({where:data});
 if(cached)return cached.vector;
 const vector=await embed(textOf(t));
 await db.$transaction(async tx=>{
  const c=await current(tx,j);
  if(t.id!==j.ticketId&&!(await candidates(c,[t.id])).some(x=>x.version===t.version))throw fail("SUGGESTION_STALE");
  await tx.embedding.createMany({data:[{...data,vector}],skipDuplicates:true});
 });
 return vector;
}
async function compute(j:AIJob){
 const c=await current(db,j);
 const input=textOf(c.ticket);
 if(j.type==="CATEGORY_CLASSIFICATION"){
  const categories=await db.category.findMany({where:{workspaceId:j.workspaceId,active:true,id:{not:c.ticket.categoryId}},select:{id:true,name:true},take:61});
  return classify(input,categories);
 }
 const ranked=[];
 const prior=(await candidates(c)).slice(0,6);
 if(prior.length){
  const source=await embedding(j,c.ticket);
  for(const other of prior){
   const now=await current(db,j);
   if(!(await candidates(now,[other.id])).some(t=>t.version===other.version))continue;
   const v=await embedding(j,other);
   let similarity=cosine(source,v);
   if(process.env.AI_PGVECTOR==="true"){
    const rows=await db.$queryRaw<{score:number}[]>`
      SELECT 1-(a.embedding <=> b.embedding) AS score
      FROM "AIEmbedding768" a JOIN "AIEmbedding768" b
      ON a."workspaceId"=b."workspaceId" AND a.model=b.model
      WHERE a."workspaceId"=${j.workspaceId}::uuid AND a.model=${model()}
      AND a."ticketId"=${j.ticketId}::uuid AND b."ticketId"=${other.id}::uuid
      AND a."sourceVersion"=${j.sourceTicketVersion} AND b."sourceVersion"=${other.version}`;
    if(!rows[0])continue;
    similarity=rows[0].score;
   }
   const same=orders(input).some(x=>orders(textOf(other)).includes(x));
   if(similarity>=(same?0.76:0.88))ranked.push({ticketId:other.id,version:other.version,
    score:similarity+(same?0.08:0),reason:same?"Similar text and matching order":"Similar issue description"});
  }
 }
 const list=ranked.sort((a,b)=>b.score-a.score).slice(0,3).map(({score,...rest})=>rest);
 return {kind:list.length?"MATCHES" as const:"NO_MATCH" as const,candidates:list};
}
export async function processOne(){
 await db.aIJob.updateMany({where:{status:"RUNNING",availableAt:{lte:new Date()},attempts:{gte:3}},data:{status:"FAILED",errorCode:"WORKER_TIMEOUT"}});
 const j=await db.$transaction(async tx=>{
  const rows=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "AIJob" WHERE status IN ('QUEUED','RUNNING') AND "availableAt"<=now() AND attempts<3 ORDER BY "availableAt" LIMIT 1 FOR UPDATE SKIP LOCKED`;
  if(!rows[0])return null;
  return tx.aIJob.update({where:{id:rows[0].id},data:{status:"RUNNING",attempts:{increment:1},availableAt:new Date(Date.now()+180000)}});
 });
 if(!j)return false;
 const where={id:j.id,attempts:j.attempts,status:"RUNNING"};
 try{
  const result=await compute(j);
  await db.$transaction(async tx=>{
   const c=await current(tx,j);
   if(result.kind==="SUGGESTED"&&!await tx.category.findFirst({where:{id:result.categoryId,workspaceId:j.workspaceId,active:true}}))throw fail("CATEGORY_UNAVAILABLE");
   if("candidates" in result&&(await visibleMatches(c,result)).length!==result.candidates.length)throw fail("SUGGESTION_STALE");
   const row=await tx.aIReview.create({data:{workspaceId:j.workspaceId,ticketId:j.ticketId,sourceTicketVersion:j.sourceTicketVersion,requestedBy:j.requestedBy,type:j.type,result}});
   if(!(await tx.aIJob.updateMany({where,data:{status:"SUCCEEDED",suggestionId:row.id,errorCode:null}})).count)throw fail("CANCELLED");
  },{isolationLevel:"Serializable"});
 }catch(e){
  const retry=j.attempts<3&&((e instanceof ProviderFailure&&e.retry)||(e as {code?:string})?.code==="P2034");
  const errorCode=e instanceof ProviderFailure||e instanceof AppError?e.code:"AI_JOB_FAILED";
  await db.aIJob.updateMany({where,data:{status:retry?"QUEUED":"FAILED",errorCode,availableAt:new Date(Date.now()+5000*2**j.attempts)}});
 }
 return true;
}
