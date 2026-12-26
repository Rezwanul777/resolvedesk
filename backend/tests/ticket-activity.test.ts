import test from "node:test";
import assert from "node:assert/strict";
import type { Prisma, PrismaClient } from "../src/generated/prisma/client.js";
import { activityRequest, listActivity } from "../src/app/modules/ticket/activity/service.js";
const workspaceId="2b2699b3-4c36-4bc8-900f-86322b9ba02e";
const ticketId="6f52b448-b79c-4ab0-9839-190e68bfd982";
const cursor="0eaeedd6-296f-4b65-9350-e55eb5e60a94";
function fixture(roles=["CUSTOMER"],visible=true,valid=true){
  let ticket: Prisma.TicketWhereInput|undefined;
  let args: Prisma.ActivityFindManyArgs={};
  let anchor: Prisma.ActivityWhereInput|undefined;
  const row={id:cursor,action:"STATUS_CHANGED",actorMemberId:"secret",createdAt:new Date(0),
    oldValue:{ownerId:"private"},newValue:{status:"OPEN",note:"hidden"}};
  const tx={
    member:{findUnique:()=>({id:"m",active:true,roles:roles.map(role=>({role}))})},
    ticket:{findFirst:(a:Prisma.TicketFindFirstArgs)=>{ticket=a.where;return visible?{id:ticketId}:null;}},
    activity:{
      findFirst:(a:Prisma.ActivityFindFirstArgs)=>{anchor=a.where;return valid?{id:cursor}:null;},
      findMany:(a:Prisma.ActivityFindManyArgs)=>{args=a;return a.cursor?[]:[row,{...row,id:"next"}];},
    },
  };
  const db={$transaction:(fn:(t:typeof tx)=>unknown)=>fn(tx)} as unknown as PrismaClient;
  return {args:()=>args,ticket:()=>ticket,anchor:()=>anchor,
    run:(query={})=>listActivity(db,"u",activityRequest.parse({workspaceId,ticketId,query}))};
}
test("customer public status projection and ownership",async()=>{
  const f=fixture(); const result=await f.run({limit:"1"});
  assert.deepEqual(f.ticket(),{workspaceId,id:ticketId,requesterId:"m"});
  assert.deepEqual(f.args().where,{workspaceId,ticketId,visibility:"PUBLIC",action:{in:["TICKET_CREATED","STATUS_CHANGED"]}});
  assert.deepEqual(result.data,[{id:cursor,action:"STATUS_CHANGED",createdAt:new Date(0),oldValue:null,newValue:{status:"OPEN"}}]);
  assert.equal(result.meta.nextCursor,cursor);
  assert.equal(f.args().take,2);
});
test("visible cursor, stable order, no repeated anchor",async()=>{
  const f=fixture(); assert.deepEqual(await f.run({cursor}),{data:[],meta:{nextCursor:null}});
  assert.deepEqual(f.anchor(),{...f.args().where,id:cursor});
  assert.partialDeepStrictEqual(f.args(),{cursor:{id:cursor},skip:1,take:21,orderBy:[{createdAt:"desc"},{id:"desc"}]});
});
test("hidden or foreign cursor",async()=>{
  const f=fixture(["CUSTOMER"],true,false);
  await assert.rejects(f.run({cursor}),{status:400,code:"INVALID_CURSOR"});
  assert.deepEqual(f.args(),{});
});
test("manager sees internal events",async()=>{
  const f=fixture(["MANAGER"]); await f.run();
  assert.deepEqual(f.ticket(),{workspaceId,id:ticketId});
  assert.deepEqual(f.args().where,{workspaceId,ticketId});
  assert.equal(f.args().select?.actorMemberId,true);
});
test("dual-role staff requires active team",async()=>{
  const f=fixture(["AGENT","CUSTOMER"]); await f.run(); assert.equal(f.ticket()?.requesterId,"m");
  await f.run({view:"staff"});
  assert.deepEqual(f.ticket()?.team,{active:true,members:{some:{workspaceId,memberId:"m",active:true}}});
});
test("invisible ticket before cursor lookup",async()=>{
  const f=fixture(["AGENT"],false); await assert.rejects(f.run({cursor}),{status:404});
  assert.equal(f.anchor(),undefined);
});
test("customer cannot elevate",async()=>{
  await assert.rejects(fixture().run({view:"staff"}),{status:403});
});
test("invalid parameters",()=>{
  for(const query of [{limit:"0"},{limit:"101"},{limit:"2.5"},{cursor:"bad"},{visibility:"INTERNAL"}])
    assert.throws(()=>activityRequest.parse({workspaceId,ticketId,query}));
});
