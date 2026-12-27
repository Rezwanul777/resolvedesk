import { logger } from "../lib/logger.js";

export type TicketKey = {workspaceId:string; ticketId:string};
export type Update = TicketKey & {version:number; status:string; publicChange:boolean};
export type LiveEvent =
  | {kind:"access"; workspaceId:string}
  | ({kind:"updated"} & Update)
  | ({kind:"message"; messageId:string} & Update)
  | ({kind:"notification"; recipientMemberId:string; recipientUserId?:string; id:string; type:string; createdAt:Date} & TicketKey);

// One dispatcher per Prisma client. Publishing never turns a committed write into an HTTP error.
type Sink = (event:LiveEvent)=>Promise<void>;
const consumers = new WeakMap<object,Sink>();
export function listen(db:object, sink:Sink) {
  consumers.set(db,sink);
  return () => { if (consumers.get(db) === sink) consumers.delete(db); };
}
export function publish(db:object,event:LiveEvent) {
  void consumers.get(db)?.(event).catch(()=>logger.warn("socket_delivery_failed",{kind:event.kind}));
}

export async function deliver(db:object,event:LiveEvent) {
  const sink=consumers.get(db);
  if (!sink) throw new Error("Realtime dispatcher unavailable");
  await sink(event);
}
