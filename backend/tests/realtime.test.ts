import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {randomUUID} from "node:crypto";
import {once as nodeOnce} from "node:events";
import {setTimeout as wait} from "node:timers/promises";
import {io,type Socket} from "socket.io-client";
import type {PrismaClient} from "../src/generated/prisma/client.js";
import {attachRealtime} from "../src/app/realtime/server.js";
import {publish} from "../src/app/realtime/events.js";
import {jwtUtils} from "../src/app/utils/jwt.js";
import {sendMessage,sendRequest} from "../src/app/modules/ticket/messages/send.js";
import {openTicket,type Reply} from "../src/client/live-ticket.js";

function once(socket:Socket,event:string):Promise<any[]> {return new Promise(resolve=>socket.once(event,(...args)=>resolve(args)));}
test("live ticket transport",{timeout:18000},async t=>{
  const secret=randomUUID(), origin="http://localhost:3000";
  const workspaceId=randomUUID(),ticketId=randomUUID(),key={workspaceId,ticketId};
  const user=(id:string)=>({userId:id,name:id,email:id+"@example.test",role:"CUSTOMER"});
  const token=(id:string)=>jwtUtils.createToken(user(id),secret,"2m");
  let activeTeam=true, blocked=false, rollback=false, committed=false;
  const rows:Reply[]=[];
  let saved:Record<string,unknown>|null=null;
  const tx={
    user:{findUnique:({where}:{where:{id:string}})=>({...user(where.id),status:blocked?"BLOCKED":"ACTIVE"})},
    member:{findUnique:({where}:{where:{workspaceId_userId:{workspaceId:string;userId:string}}})=>{
      const {userId:id,workspaceId:w}=where.workspaceId_userId;
      return w===workspaceId?{id,active:true,roles:[{role:id==="agent"?"AGENT":"CUSTOMER"}]}:null;
    }},
    ticket:{
      findFirst:({where}:{where:{id:string;team?:object;requesterId?:string}})=>
        where.id===ticketId && (where.team?activeTeam:where.requesterId==="buyer")?
        {status:"OPEN",owner:{memberId:"agent",active:true}}:null,
      update:()=>({version:2,status:"OPEN"})
    },
    message:{
      findFirst:({where}:{where:{id?:string}})=>{
        if(!where.id) return saved;
        assert.equal(committed,true);
        return {...saved,author:{user:{name:"agent"}}};
      },
      create:({data}:{data:object})=>saved={...data,id:randomUUID(),isInitial:false}
    },
    $queryRaw:()=>[{id:ticketId}],activity:{create:()=>{}},sLATarget:{updateMany:()=>{}}
  };
  const db={...tx,$transaction:async(fn:(v:typeof tx)=>Promise<unknown>)=>{
    committed=false;
    const result=await fn(tx);
    if(rollback){saved=null;throw Error("rollback");}
    committed=true;return result;
  }} as unknown as PrismaClient;
  const afters:string[]=[];
  const http=createServer((req,res)=>{
    const after=new URL(req.url!,"http://test").searchParams.get("after")||"";
    afters.push(after);
    const page=after?rows.slice(rows.findIndex(m=>m.id===after)+1):rows.slice(-50);
    res.end(JSON.stringify({data:page.slice(0,50),meta:{nextCursor:page.length>50?page[49]!.id:null}}));
  });
  const rt=attachRealtime(http,db,origin,secret);
  http.listen(0,"127.0.0.1");await nodeOnce(http,"listening");
  const addr=http.address();assert.ok(addr&&typeof addr!=="string");
  const host="http://127.0.0.1:"+addr.port;
  const clients:Socket[]=[];
  t.after(async()=>{clients.forEach(s=>s.disconnect());await rt.close();});
  function connect(jwt:string,source=origin){
    const s=io(host,{forceNew:true,transports:["websocket"],auth:{token:jwt},
      extraHeaders:{Origin:source},reconnection:false,timeout:1500});
    clients.push(s);return s;
  }
  const request=(s:Socket,event="ticket:subscribe",p:object=key)=>s.timeout(1500).emitWithAck(event,p);
  await t.test("reject invalid token, expired JWT and untrusted origin",async()=>{
    for(const [jwt,source] of [["bad",origin],[jwtUtils.createToken(user("buyer"),secret,-1),origin],
      [token("buyer"),"https://invalid.example"]] as const){
      await once(connect(jwt,source),"connect_error");
    }
  });
  const buyer=connect(token("buyer")),agent=connect(token("agent")),other=connect(token("other"));
  await t.test("requester and staff allowed, foreign users and workspaces denied",async()=>{
    assert.ok((await request(buyer)).ok);
    assert.ok((await request(agent)).ok);
    assert.equal((await request(other)).status,404);
    assert.equal((await request(other,"ticket:subscribe",{...key,workspaceId:randomUUID()})).ok,false);
    assert.equal((await request(other,"ticket:subscribe",{...key,view:"staff"})).ok,false);
    assert.equal((await request(other,"ticket:subscribe",{...key,userId:"buyer"})).ok,false);
  });
  const counts=[0,0,0];
  [buyer,agent,other].forEach((s,i)=>s.on("message:created",()=>{counts[i]=counts[i]!+1;}));
  function send(visibility="PUBLIC"){
    return sendMessage(db,"agent",sendRequest.parse({...key,query:{view:"staff"},
      body:{visibility,body:"sample",clientMessageId:visibility}}));
  }
  await t.test("no delivery on rollback, once after commit, no duplicate on retry",async()=>{
    rollback=true;await assert.rejects(send(),/rollback/);rollback=false;
    await wait(35);assert.deepEqual(counts,[0,0,0]);
    const received=once(buyer,"message:created");
    await send();const [event]=await received;
    assert.equal(event.message.authorName,"agent");
    assert.equal(event.message.clientMessageId,undefined);
    await send();await wait(60);assert.deepEqual(counts,[1,1,0]);
  });
  await t.test("internal notes and internal updates stay in staff view",async()=>{
    saved=null;
    let leaked=false;buyer.once("ticket:updated",()=>{leaked=true;});
    const got=once(agent,"message:created");await send("INTERNAL");await got;
    await wait(40);assert.deepEqual(counts,[1,2,0]);assert.equal(leaked,false);
  });
  await t.test("typing uses authenticated identity and stops; customer cannot type internal",async()=>{
    const p={...key,visibility:"PUBLIC",isTyping:true};
    assert.equal((await request(buyer,"ticket:typing",{...p,visibility:"INTERNAL"})).ok,false);
    const start=once(buyer,"ticket:typing");await request(agent,"ticket:typing",p);
    assert.equal((await start)[0].name,"agent");
    const stop=once(buyer,"ticket:typing");await request(agent,"ticket:typing",{...p,isTyping:false});
    assert.equal((await stop)[0].isTyping,false);
  });
  await t.test("saved notification reaches recipient only",async()=>{
    let leaked=false;buyer.once("notification:created",()=>{leaked=true;});
    const got=once(agent,"notification:created");
    publish(db,{...key,kind:"notification",recipientMemberId:"agent",id:randomUUID(),type:"ASSIGNMENT",createdAt:new Date()});
    await got;await wait(35);assert.equal(leaked,false);
  });
  await t.test("access refresh revokes team; unsubscribe suppresses delivery",async()=>{
    const revoked=once(agent,"ticket:revoked");activeTeam=false;publish(db,{kind:"access",workspaceId});await revoked;
    assert.ok((await request(buyer,"ticket:unsubscribe")).ok);
    activeTeam=true;saved=null;await send();await wait(45);assert.deepEqual(counts,[1,2,0]);
  });
  await t.test("reconnect reads all pages after a cursor and deduplicates concurrent events",async()=>{
    const states:string[]=[];let ids:string[]=[];
    const add=()=>rows.push({id:randomUUID(),ticketId,body:"body",authorName:"agent",visibility:"PUBLIC",
      createdAt:new Date(1700000000000+rows.length).toISOString(),isInitial:false});
    for(let i=0;i<51;i++) add();
    const session=openTicket({...key,origin:host,token:()=>token("buyer"),view:"customer",
      onState:s=>states.push(s),onMessages:m=>{ids=m.map(x=>x.id);}});
    try{
      const ready=async(n:number)=>{for(let i=0;i<100&&states.filter(x=>x==="Live").length<n;i++) await wait(15);};
      await ready(1);assert.equal(ids.length,50);
      session.pause();for(let i=0;i<53;i++)add();
      session.reconnect();await ready(2);
      assert.deepEqual(afters,["",rows[50]!.id,rows[100]!.id]);
      assert.deepEqual(ids,rows.slice(1).map(m=>m.id));
      saved={...rows.at(-1)!};
      publish(db,{kind:"message",...key,publicChange:true,version:3,status:"OPEN",messageId:rows.at(-1)!.id});
      await wait(40);assert.equal(ids.length,103);
    }finally{session.close();}
  });
  await t.test("blocked account is disconnected at delivery",async()=>{
    assert.ok((await request(buyer)).ok);blocked=true;
    const ended=once(buyer,"disconnect");publish(db,{...key,kind:"updated",version:4,status:"OPEN",publicChange:true});
    await ended;
  });
});
