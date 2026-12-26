import { z } from "zod";
import type { Prisma, PrismaClient } from "../../../generated/prisma/client.js";
import { AppError } from "../../utils/app-error.js";

const date = z.iso.date().refine(value => value >= "0001-01-01" && value < "9999-12-31");
export const reportRequest = z.object({
  workspaceId: z.uuid(),
  query: z.strictObject({
    from: date.optional(), to: date.optional(), teamId: z.uuid().optional(), ownerId: z.uuid().optional(),
  }),
});
type Input = z.infer<typeof reportRequest>;
const dayMs = 86400000;
function shift(day: string, n: number) {
  return new Date(Date.parse(day) + n * dayMs).toISOString().slice(0,10);
}

export function dateRange(zone: string, query: Input["query"], now: Date) {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("sv-SE", {timeZone: zone, dateStyle:"short"});
  } catch {
    throw new AppError(409,"INVALID_WORKSPACE_TIMEZONE","Check the workspace time zone.");
  }
  const to = query.to ?? format.format(now);
  const from = query.from ?? shift(to,-6);
  if (from > to) throw new AppError(400,"INVALID_DATE_RANGE","from must not follow to.");
  // Find the first instant of each local date independently, including 23/25-hour days.
  function boundary(day: string) {
    let lo = Date.parse(day) - 2*dayMs, hi = lo + 4*dayMs;
    while (lo < hi) {
      const mid = Math.floor((lo+hi)/2);
      if (format.format(mid) < day) lo = mid+1;
      else hi = mid;
    }
    return new Date(lo);
  }
  return {from,to,createdAt:{gte:boundary(from),lt:boundary(shift(to,1))}};
}

type Entry = {
  status:string; createdAt:Date; firstResolvedAt:Date|null;
  slaTargets:{kind:string;dueAt:Date;completedAt:Date|null}[];
};
function average(sum:number,count:number) {
  return count ? Math.round(sum/count*100)/100 : null;
}
export function accumulator(now:Date) {
  let volume=0, backlog=0, slaMet=0, slaEligible=0;
  let replySum=0, replies=0, resolutionSum=0, resolutions=0, stars=0, ratings=0;
  return {
    add(t:Entry) {
      volume++;
      if (["OPEN","IN_PROGRESS","WAITING_FOR_CUSTOMER"].includes(t.status)) backlog++;
      let resolution = t.firstResolvedAt;
      for (const target of t.slaTargets) {
        const done = target.completedAt;
        if (done || target.dueAt < now) slaEligible++;
        if (done && done <= target.dueAt) slaMet++;
        if (done && target.kind === "FIRST_REPLY") {
          replySum += done.getTime()-t.createdAt.getTime();
          replies++;
        }
        if (target.kind === "RESOLUTION") resolution ??= done;
      }
      if (resolution) {
        resolutionSum += resolution.getTime()-t.createdAt.getTime();
        resolutions++;
      }
    },
    rate(value:number) {
      if (Number.isInteger(value) && value>=1 && value<=5) { stars+=value; ratings++; }
    },
    result() {
      return {volume,backlog,avgFirstReplyMinutes:average(replySum/60000,replies),
        avgResolutionMinutes:average(resolutionSum/60000,resolutions),slaMet,slaEligible,
        slaCompliancePct:average(slaMet*100,slaEligible),csatAverage:average(stars,ratings),csatCount:ratings};
    },
  };
}

// The supplied Prisma client has no Feedback model. Use the documented table only if present.
async function feedbackShape(tx:Prisma.TransactionClient) {
  const columns = await tx.$queryRaw<{attname:string}[]>`
    SELECT attname::text FROM pg_catalog.pg_attribute
    WHERE attrelid = to_regclass('"Feedback"') AND attnum > 0 AND NOT attisdropped`;
  const names = new Set(columns.map(c=>c.attname));
  return { available:names.has("stars") && names.has("ticketId"), scoped:names.has("workspaceId") };
}

export async function summary(db:PrismaClient,userId:string,input:Input,now=new Date()) {
  const {workspaceId,query}=input;
  return db.$transaction(async tx=>{
    const member=await tx.member.findUnique({
      where:{workspaceId_userId:{workspaceId,userId}},
      select:{active:true,roles:{select:{role:true}},workspace:{select:{timeZone:true}}},
    });
    if (!member?.active) throw new AppError(404,"WORKSPACE_NOT_FOUND","Workspace unavailable.");
    if (!member.roles.some(r=>r.role==="MANAGER"))
      throw new AppError(403,"REPORT_FORBIDDEN","Workspace manager role required.");
    const timeZone=member.workspace.timeZone;
    const {from,to,createdAt}=dateRange(timeZone,query,now);
    const feedback=await feedbackShape(tx);
    const stats=accumulator(now);
    let lastId:string|undefined;
    const size=500;
    for (;;) {
      const tickets:EntryWithId[]=await tx.ticket.findMany({
        where:{workspaceId,createdAt,teamId:query.teamId,ownerId:query.ownerId,
          ...(lastId?{id:{gt:lastId}}:{})},
        take:size,orderBy:{id:"asc"},
        select:{id:true,status:true,createdAt:true,firstResolvedAt:true,
          slaTargets:{select:{kind:true,dueAt:true,completedAt:true}}},
      });
      for (const ticket of tickets) stats.add(ticket);
      if (feedback.available && tickets.length) {
        const ids=tickets.map(t=>t.id);
        const scores=await tx.$queryRaw<{stars:number}[]>`
          SELECT f."stars"::int AS stars FROM "Feedback" f
          JOIN "Ticket" t ON t."id" = f."ticketId"
          WHERE t."workspaceId" = ${workspaceId}::uuid AND t."id" = ANY(${ids}::uuid[])
          AND (NOT ${feedback.scoped} OR to_jsonb(f)->>'workspaceId' = t."workspaceId"::text)`;
        for (const score of scores) stats.rate(score.stars);
      }
      if (tickets.length<size) break;
      lastId=tickets[tickets.length-1]!.id;
    }
    return {data:stats.result(),meta:{from,to,timeZone,csatAvailable:feedback.available}};
  },{isolationLevel:"RepeatableRead",timeout:30000});
}
type EntryWithId=Entry & {id:string};
