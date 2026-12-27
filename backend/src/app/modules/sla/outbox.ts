import { prisma } from "../../lib/prisma.js";
import { logger } from "../../lib/logger.js";
import { deliver } from "../../realtime/events.js";

// Single API instance. Socket events are hints; refresh the inbox after reconnect.
// Clients merge by notification ID in case a crash occurs before acknowledgement.
export async function drainOutbox() {
  const rows=await prisma.notificationOutbox.findMany({
    orderBy:[{createdAt:"asc"},{notificationId:"asc"}],take:50,
    include:{notification:{include:{member:{select:{userId:true}}}}},
  });
  for (const {notification:n} of rows) {
    await deliver(prisma,{kind:"notification",recipientMemberId:n.memberId,recipientUserId:n.member.userId,
      id:n.id,type:n.type,createdAt:n.createdAt,ticketId:n.ticketId,workspaceId:n.workspaceId});
    await prisma.notificationOutbox.deleteMany({where:{notificationId:n.id}});
  }
  return rows.length;
}

export function startOutbox() {
  let busy=false;
  const timer=setInterval(async()=>{
    if (busy) return;
    busy=true;
    try { await drainOutbox(); }
    catch { logger.warn("notification_dispatch_failed"); }
    finally { busy=false; }
  },2000).unref();
  return ()=>clearInterval(timer);
}
