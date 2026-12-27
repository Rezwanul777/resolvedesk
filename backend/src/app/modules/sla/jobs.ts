import { prisma } from "../../lib/prisma.js";
import { nextPriority, slaStatus } from "./clock.js";

type Job = {targetId:string; stage:"WARNING"|"BREACH"; ticketId:string};

// Locks are the claim. A crash rolls back the claim and all effects together.
export async function processSlaJob() {
  return prisma.$transaction(async tx => {
    const [job] = await tx.$queryRaw<Job[]>`
      SELECT j."targetId",j.stage,s."ticketId" FROM "SLAJob" j
      JOIN "SLATarget" s ON s.id=j."targetId"
      WHERE j."finishedAt" IS NULL AND j."runAt" <= now()
      ORDER BY j."runAt",j."targetId" LIMIT 1 FOR UPDATE OF j SKIP LOCKED`;
    if (!job) return false;
    const {targetId,stage,ticketId} = job;
    // Serialize against ticket replies, status changes and the other target.
    await tx.$queryRaw`SELECT id FROM "Ticket" WHERE id=${ticketId}::uuid FOR UPDATE`;
    const target = await tx.sLATarget.findUniqueOrThrow({where:{id:targetId},
      include:{ticket:{include:{owner:{include:{member:{include:{roles:true}},team:true}}}}}});
    const clock = await tx.$queryRaw<{now:Date}[]>`SELECT clock_timestamp() AS now`;
    const now = clock[0]!.now;
    const state = slaStatus(target,now);
    const fired = stage==="WARNING" ? state==="WARNING" : state==="BREACHED";
    await tx.sLAJob.update({where:{targetId_stage:{targetId,stage}},data:{finishedAt:now,fired}});
    if (!fired) return true;

    const {workspaceId,ticket,kind} = target;
    const {owner,priority} = ticket;
    const managers = await tx.member.findMany({where:{workspaceId,active:true,roles:{some:{role:"MANAGER"}}},
      select:{id:true,escalationSettings:{where:{workspaceId},select:{id:true}}}});
    const configured = managers.filter(m=>m.escalationSettings.length);
    const recipients = new Set((configured.length ? configured : managers).map(m=>m.id));
    if (owner?.active && owner.team.active && owner.member.active &&
        owner.member.roles.some(r=>r.role==="AGENT" || r.role==="MANAGER")) recipients.add(owner.memberId);
    const type = stage==="WARNING" ? "SLA_WARNING" : "SLA_BREACH";
    const next = stage==="BREACH" ? nextPriority(priority) : priority;
    if (next!==priority) await tx.ticket.update({where:{id:ticketId},
      data:{priority:next,version:{increment:1},lastActivityAt:now}});
    await tx.activity.create({data:{workspaceId,ticketId,action:type,visibility:"INTERNAL",
      oldValue:{priority},newValue:{priority:next,kind,targetId,dueAt:target.dueAt.toISOString()}}});
    if (recipients.size) await tx.notification.createMany({skipDuplicates:true,
      data:Array.from(recipients,memberId=>({memberId,workspaceId,ticketId,type,dedupeKey:type+":"+targetId}))});
    return true;
  }, {timeout:15000});
}
