import { io } from "socket.io-client";

export type Reply = {id:string;ticketId:string;body:string;visibility:"PUBLIC"|"INTERNAL";
  attachments?:{id:string;fileName:string;contentType:string;byteSize:number}[];
  authorName:string;createdAt:string;isInitial:boolean};
type Options = {
  origin:string; workspaceId:string; ticketId:string; view:"staff"|"customer";
  token:()=>string; onMessages:(messages:Reply[])=>void; onState:(state:string)=>void;
  onNotification?:(event:{id:string;ticketId:string;workspaceId:string;type:string;createdAt:string})=>void;
  onTyping?:(data:{name:string;isTyping:boolean;expiresAt:string;visibility:string})=>void;
  onUpdate?:(data:{ticketId:string;version:number;status:string})=>void;
};

// Create one instance per open conversation. Dispose on navigation or identity change.
export function openTicket(o:Options) {
  const target={workspaceId:o.workspaceId,ticketId:o.ticketId};
  const socket=io(o.origin,{autoConnect:false,forceNew:true,transports:["websocket"],
    auth:done=>done({token:o.token()})});
  const rows=new Map<string,Reply>();
  let cursor="", generation=0, ready=false, disposed=false, latestVersion=0;
  let controller:AbortController|undefined;
  const render=()=>o.onMessages([...rows.values()].sort((a,b)=>
    a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id)));
  function invalidate() {
    generation++;
    controller?.abort();
    ready=false;
  }
  function close(){
    if(disposed) return;
    disposed=true;
    invalidate();
    if(socket.connected) socket.emit("ticket:unsubscribe",target);
    socket.removeAllListeners();
    socket.disconnect();
    rows.clear();
    o.onMessages([]);
  }
  function revoked(){
    close();
    o.onState("Access unavailable");
  }
  socket.on("ticket:revoked",revoked);
  socket.on("message:created",({ticketId,message}:{ticketId:string;message:Reply})=>{
    if(ticketId!==o.ticketId || message.ticketId!==ticketId || rows.has(message.id)) return;
    if(o.view==="customer" && message.visibility!=="PUBLIC") return;
    rows.set(message.id,message);
    if(ready) render();
  });
  socket.on("ticket:updated",update=>{
    if(update.ticketId===o.ticketId && update.version>latestVersion){
      latestVersion=update.version;
      o.onUpdate?.(update);
    }
  });
  socket.on("notification:created",e=>{
    if(e.workspaceId===o.workspaceId && e.ticketId===o.ticketId && o.view==="staff") o.onNotification?.(e);
  });
  socket.on("ticket:typing",data=>{if(data.ticketId===o.ticketId) o.onTyping?.(data);});
  socket.on("connect_error",error=>{
    if(error.message==="UNAUTHORIZED") return revoked();
    o.onState("Connection failed");
  });
  socket.on("disconnect",reason=>{
    invalidate();
    if(reason==="io server disconnect") return revoked();
    o.onState("Disconnected");
  });
  socket.on("connect",async()=>{
    invalidate();
    const run=generation;
    controller=new AbortController();
    const signal=controller.signal;
    try{
      const ack=await socket.timeout(7000).emitWithAck("ticket:subscribe",{...target,view:o.view});
      if(run!==generation) return;
      if(!ack?.ok) return revoked();
      // Only advance from ordered HTTP pages. Live packets may arrive out of order.
      let after=cursor;
      do {
        const params=new URLSearchParams({view:o.view,limit:"50"});
        if(after) params.set("after",after);
        const url=o.origin+"/api/v1/workspaces/"+o.workspaceId+"/tickets/"+o.ticketId+"/messages?"+params;
        const res=await fetch(url,{headers:{Authorization:"Bearer "+o.token()},credentials:"omit",signal});
        if(run!==generation) return;
        if([401,403,404].includes(res.status)) return revoked();
        if(!res.ok) throw Error();
        const page=await res.json() as {data:Reply[];meta:{nextCursor:string|null}};
        if(run!==generation) return;
        for(const message of page.data) rows.set(message.id,message);
        cursor=page.data.at(-1)?.id??cursor;
        // On first load nextCursor points backwards, not forwards.
        if(!after || !page.meta.nextCursor) break;
        after=page.meta.nextCursor;
      } while(after);
      ready=true;
      render();
      o.onState("Live");
    } catch {
      if(run===generation) o.onState("Sync failed. Reconnect to retry.");
    }
  });
  socket.connect();
  return {close, pause:()=>socket.disconnect(),reconnect:()=>{if(!disposed) socket.disconnect().connect();},
    typing(visibility:"PUBLIC"|"INTERNAL",isTyping:boolean){
      if(ready) socket.volatile.emit("ticket:typing",{...target,visibility,isTyping});
    }};
}
