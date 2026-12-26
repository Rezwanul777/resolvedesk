import test from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient, Prisma } from "../src/generated/prisma/client.js";
import { sendRequest,sendMessage } from "../src/app/modules/ticket/messages/send.js";

const workspaceId="2b2699b3-4c36-4bc8-900f-86322b9ba02e";
const ticketId="6f52b448-b79c-4ab0-9839-190e68bfd982";
const payload={body:"Please check again",visibility:"PUBLIC",clientMessageId:"msg-01"};
function fixture(role="CUSTOMER",status="OPEN",owner="m") {
  const updates:unknown[]=[], events:unknown[]=[], deadlines:unknown[]=[];
  let saved:unknown=null;
  let locked=false;
  const tx={
    member:{findUnique:()=>({id:"m",active:true,roles:[{role}]})},
    $queryRaw:(strings:TemplateStringsArray,...ids:string[])=>{
      assert.match(strings.join("?"),/FOR UPDATE/);
      assert.deepEqual(ids,[workspaceId,ticketId]); locked=true; return [{id:ticketId}];
    },
    ticket:{
      findFirst:({where}:Prisma.TicketFindFirstArgs)=>{
        assert.ok(locked); assert.partialDeepStrictEqual(where,{workspaceId,id:ticketId});
        if(role==="CUSTOMER") assert.equal(where?.requesterId,"m");
        return status==="missing"?null:{status,owner:{active:true,memberId:owner}};
      },
      update:(args:unknown)=>updates.push(args),
    },
    message:{
      findFirst:({where}:Prisma.MessageFindFirstArgs)=>{
        assert.deepEqual(where,{workspaceId,ticketId,authorId:"m",clientMessageId:"msg-01"});return saved;
      },
      create:({data}:Prisma.MessageCreateArgs)=>saved={...data,id:"saved",isInitial:false},
    },
    activity:{create:(args:unknown)=>events.push(args)},
    sLATarget:{updateMany:(args:unknown)=>deadlines.push(args)},
  };
  const db={$transaction:(fn:(t:typeof tx)=>unknown)=>fn(tx)} as unknown as PrismaClient;
  return {updates,events,deadlines,run:(extra={},query={})=>sendMessage(db,"u",sendRequest.parse({
    workspaceId,ticketId,query,body:{...payload,...extra},
  }))};
}
test("public customer reply increments version without completing SLA",async()=>{
  const f=fixture(); await f.run();
  assert.partialDeepStrictEqual(f.updates[0],{data:{version:{increment:1}}});
  assert.equal(f.deadlines.length,0);
});
test("no customer notes or escalation to staff",async()=>{
  await assert.rejects(fixture().run({visibility:"INTERNAL"}),{status:403});
  await assert.rejects(fixture().run({},{view:"staff"}),{status:403});
});
test("assigned agent public reply completes pending FIRST_REPLY only",async()=>{
  const f=fixture("AGENT"); const message=await f.run();
  assert.deepEqual(f.deadlines,[{where:{workspaceId,ticketId,kind:"FIRST_REPLY",completedAt:null},data:{completedAt:message.createdAt}}]);
});
test("unassigned agent denied",async()=>{
  await assert.rejects(fixture("AGENT","OPEN","other").run(),{status:403});
});
test("manager note is internal and leaves SLA unchanged",async()=>{
  const f=fixture("MANAGER","OPEN","other"); await f.run({visibility:"INTERNAL"});
  assert.equal(f.deadlines.length,0);
  assert.partialDeepStrictEqual(f.events[0],{data:{action:"NOTE_ADDED",visibility:"INTERNAL"}});
});
test("waiting customer reply resumes work with public status event",async()=>{
  const f=fixture("CUSTOMER","WAITING_FOR_CUSTOMER"); await f.run();
  assert.partialDeepStrictEqual(f.updates[0],{data:{status:"IN_PROGRESS"}});
  assert.partialDeepStrictEqual(f.events[1],{data:{action:"STATUS_CHANGED",visibility:"PUBLIC"}});
});
test("explicit reopen replays without changing version again",async()=>{
  const f=fixture("CUSTOMER","RESOLVED"); const body={requestReopen:true};
  const original=await f.run(body); assert.deepEqual(await f.run(body),original);
  assert.equal(f.updates.length,1); assert.equal(f.events.length,2);
  assert.partialDeepStrictEqual(f.updates[0],{data:{status:"IN_PROGRESS"}});
});
test("conflicting payload returns 409",async()=>{
  const f=fixture(); await f.run();
  for(const extra of [{body:"Changed"},{requestReopen:true}])
    await assert.rejects(f.run(extra),{code:"MESSAGE_ID_CONFLICT"});
  assert.equal(f.updates.length,1);
});
test("closed ticket rejects new replies and internal notes",async()=>{
  for(const visibility of ["PUBLIC","INTERNAL"])
    await assert.rejects(fixture("MANAGER","CLOSED").run({visibility}),{code:"TICKET_CLOSED"});
});
test("invalid reopen and invisible ticket",async()=>{
  await assert.rejects(fixture().run({requestReopen:true}),{code:"INVALID_REOPEN"});
  await assert.rejects(fixture("MANAGER","RESOLVED").run({requestReopen:true}),{status:409});
  await assert.rejects(fixture("AGENT","missing").run(),{status:404});
});
test("invalid message inputs and author spoofing",()=>{
  for(const extra of [{body:" "},{body:"a".repeat(5001)},{authorId:"other"},{clientMessageId:""},{requestReopen:"false"}])
    assert.throws(()=>fixture().run(extra));
});
