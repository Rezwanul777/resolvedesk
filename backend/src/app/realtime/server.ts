import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { z } from "zod";
import type { PrismaClient } from "../../generated/prisma/client.js";
import { jwtUtils } from "../utils/jwt.js";
import { readScope } from "../modules/ticket/read-access.js";
import { listen, type TicketKey, type LiveEvent } from "./events.js";

const key = z.strictObject({workspaceId:z.uuid(), ticketId:z.uuid()});
const subscribe = key.extend({view:z.enum(["customer","staff"]).optional()});
const typing = key.extend({visibility:z.enum(["PUBLIC","INTERNAL"]),isTyping:z.boolean()});
const claims = z.object({userId:z.string().min(1),email:z.string(),role:z.string(),name:z.string(),exp:z.number()});
type Identity = z.infer<typeof claims>;
type Target = z.infer<typeof subscribe>;
type Typing = z.infer<typeof typing>;
type Client = {socket:Socket; identity:Identity; subs:Map<string,Sub>};
type Sub = Target & {client:Client; active?:Typing; timer?:NodeJS.Timeout};
const room = (p:TicketKey)=>p.workspaceId+"/"+p.ticketId;
const denied = {ok:false,error:"TICKET_NOT_FOUND",status:404};
function ack(cb:unknown,value:object) { if(typeof cb==="function") cb(value); }

export function attachRealtime(http:HttpServer, db:PrismaClient, origin:string, secret:string) {
  const io = new Server(http,{
    serveClient:false, maxHttpBufferSize:16384,
    cors:{origin,credentials:true},
    allowRequest:(req,done)=>done(null,req.headers.origin===undefined || req.headers.origin===origin),
  });
  const clients = new Set<Client>();
  const rooms = new Map<string,Set<Sub>>();
  async function valid(id:Identity) {
    if (Date.now()>=id.exp*1000) return false;
    const user = await db.user.findUnique({where:{id:id.userId},select:{
      status:true,isDeleted:true,email:true,name:true,role:true
    }});
    return user?.status==="ACTIVE" && !user.isDeleted && user.email===id.email &&
      user.name===id.name && user.role===id.role;
  }
  io.use(async (s,next)=>{
    try {
      const h=s.handshake.headers;
      if(h.origin!==undefined && h.origin!==origin) throw Error();
      // Native clients without an Origin must explicitly provide a token.
      const cookie=h.origin===origin ? h.cookie?.match(/(?:^|;\s*)accessToken=([^;]+)/)?.[1] : undefined;
      const token=s.handshake.auth?.token ?? h.authorization?.replace(/^Bearer /i,"") ?? cookie;
      if(typeof token!=="string" || token.length>8192) throw Error();
      const result=jwtUtils.verifyToken(token,secret);
      const id=claims.parse(result.data);
      if(!result.success || !await valid(id)) throw Error();
      s.data.identity=id;
    } catch { return next(new Error("UNAUTHORIZED")); }
    next();
  });

  async function scope(c:Client,t:Target) {
    if(!await valid(c.identity)) { c.socket.disconnect(true); throw Error(); }
    const a=await readScope(db,t.workspaceId,c.identity.userId,t.view);
    const ticket=await db.ticket.findFirst({where:{...a.scope,id:t.ticketId},
      select:{status:true,owner:{select:{active:true,memberId:true}}}});
    if(!ticket || !c.socket.connected || c.identity.exp*1000<=Date.now()) throw Error();
    return {...a,ticket};
  }
  function current(sub:Sub) { return sub.client.subs.get(room(sub))===sub; }
  function remove(sub:Sub, revoked=false) {
    if(!current(sub)) return;
    const id=room(sub);
    sub.client.subs.delete(id);
    const group=rooms.get(id);
    group?.delete(sub);
    if(!group?.size) rooms.delete(id);
    stopTyping(sub);
    if(revoked) sub.client.socket.emit("ticket:revoked",{workspaceId:sub.workspaceId,ticketId:sub.ticketId});
  }
  async function visit(sub:Sub,send:(staff:boolean)=>void) {
    try {
      const a=await scope(sub.client,sub);
      if(current(sub)) send(!a.customerView);
    } catch { remove(sub,true); }
  }
  function broadcastTyping(sub:Sub, data:Typing) {
    const expiresAt=new Date(Date.now()+(data.isTyping?4000:0)).toISOString();
    for(const other of rooms.get(room(sub))??[]) {
      if(other.client.identity.userId===sub.client.identity.userId) continue;
      void visit(other,staff=>{
        if(data.isTyping && sub.active!==data) return;
        if(!staff && data.visibility==="INTERNAL") return;
        other.client.socket.emit("ticket:typing",{...data,name:sub.client.identity.name,expiresAt});
      });
    }
  }
  function stopTyping(sub:Sub) {
    clearTimeout(sub.timer);
    if(sub.active) broadcastTyping(sub,{...sub.active,isTyping:false});
    sub.active=undefined;
  }

  io.on("connection",socket=>{
    const identity=socket.data.identity as Identity;
    const client:Client={socket,identity,subs:new Map()};
    clients.add(client);
    let expiry:NodeJS.Timeout;
    function expire(){
      const remaining=identity.exp*1000-Date.now();
      if(remaining<=0) socket.disconnect(true);
      else expiry=setTimeout(expire,Math.min(remaining,2147483647)).unref();
    }
    socket.on("disconnect",()=>{
      clients.delete(client);
      clearTimeout(expiry);
      for(const sub of client.subs.values()) remove(sub);
    });
    expire();
    let start=0,count=0;
    socket.use((packet,next)=>{
      if(Date.now()-start>=10000){start=Date.now();count=0;}
      if(++count>60) return ack(packet.at(-1),{ok:false,error:"RATE_LIMITED"});
      next();
    });
    // Serialize changes so an unsubscribe cannot be overtaken by a slow subscribe.
    let pending=Promise.resolve();
    function handle(name:string,fn:(raw:unknown)=>Promise<object>) {
      socket.on(name,(raw:unknown,callback:unknown)=>{
        pending=pending.then(async()=>{
          if(socket.connected) ack(callback,await fn(raw));
        }).catch(()=>ack(callback,denied));
      });
    }
    handle("ticket:subscribe",async raw=>{
      const p=subscribe.safeParse(raw);
      if(!p.success) return {ok:false,error:"INVALID_INPUT"};
      const id=room(p.data), old=client.subs.get(id);
      if(old) remove(old);
      if(client.subs.size>=20) return {ok:false,error:"SUBSCRIPTION_LIMIT"};
      const a=await scope(client,p.data);
      // Pin the effective view. Losing CUSTOMER must never silently switch to staff.
      const sub:Sub={...p.data,client,view:a.customerView?"customer":"staff"};
      client.subs.set(id,sub);
      if(!rooms.has(id)) rooms.set(id,new Set());
      rooms.get(id)!.add(sub);
      return {ok:true};
    });
    handle("ticket:unsubscribe",async raw=>{
      const p=key.safeParse(raw);
      if(!p.success) return {ok:false,error:"INVALID_INPUT"};
      const sub=client.subs.get(room(p.data));
      if(sub) remove(sub);
      return {ok:true};
    });
    handle("ticket:typing",async raw=>{
      const p=typing.safeParse(raw);
      if(!p.success) return {ok:false,error:"INVALID_INPUT"};
      const sub=client.subs.get(room(p.data));
      if(!sub) return denied;
      const a=await scope(client,sub).catch(()=>{remove(sub,true);return null;});
      if(!a || !current(sub)) return denied;
      if(a.customerView && p.data.visibility==="INTERNAL") return denied;
      if(!p.data.isTyping){stopTyping(sub);return {ok:true};}
      const owner=a.ticket.owner;
      if(a.ticket.status==="CLOSED" || (!a.customerView && !a.manager &&
        (!owner?.active || owner.memberId!==a.memberId))) return denied;
      if(sub.active?.visibility!==p.data.visibility) stopTyping(sub);
      clearTimeout(sub.timer);
      sub.active=p.data;
      broadcastTyping(sub,p.data);
      sub.timer=setTimeout(()=>stopTyping(sub),4000).unref();
      return {ok:true};
    });
  });

  async function dispatch(e:LiveEvent) {
    if(e.kind==="access"){
      for(const group of rooms.values()) for(const sub of group)
        if(sub.workspaceId===e.workspaceId) void visit(sub,()=>{});
      return;
    }
    if(e.kind==="notification"){
      // Only the trusted persistence service may publish a saved summary.
      const view = e.type==="STATUS_CHANGE" || e.type==="STAFF_REPLY" ? "customer" : "staff";
      await Promise.all([...clients].map(async c=>{
        if(e.recipientUserId && c.identity.userId!==e.recipientUserId) return;
        await scope(c,{...e,view}).then(a=>{
          if(a.memberId===e.recipientMemberId) c.socket.emit("notification:created",{
            id:e.id,workspaceId:e.workspaceId,ticketId:e.ticketId,type:e.type,createdAt:e.createdAt});
        }).catch(()=>{});
      }));
      return;
    }
    if(!rooms.has(room(e))) return;
    const row=e.kind==="message"?await db.message.findFirst({
      where:{workspaceId:e.workspaceId,ticketId:e.ticketId,id:e.messageId},
      select:{id:true,ticketId:true,visibility:true,body:true,createdAt:true,isInitial:true,
        attachments:{select:{id:true,fileName:true,contentType:true,byteSize:true}},
        author:{select:{user:{select:{name:true}}}}}
    }):null;
    if(e.kind==="message" && !row) return;
    for(const sub of rooms.get(room(e))??[]) void visit(sub,staff=>{
      if(!staff && (!e.publicChange || row?.visibility==="INTERNAL")) return;
      const {ticketId,version,status}=e;
      if(row){
        const {author,id,body,visibility,createdAt,isInitial}=row;
        const message={id,ticketId,body,visibility,createdAt,isInitial,attachments:row.attachments??[]};
        sub.client.socket.emit("message:created",{ticketId,message:{...message,authorName:author.user.name}});
      }
      sub.client.socket.emit("ticket:updated",{ticketId,version,status});
    });
  }
  const detach=listen(db,dispatch);
  return {async close(){detach();await io.close();}};
}
