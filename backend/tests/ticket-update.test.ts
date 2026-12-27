import test from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client.js";
import { updateRequest, updateTicket } from "../src/app/modules/ticket/update/service.js";
const workspaceId="2b2699b3-4c36-4bc8-900f-86322b9ba02e";
const ticketId="6f52b448-b79c-4ab0-9839-190e68bfd982";
const teamId="0eaeedd6-296f-4b65-9350-e55eb5e60a94";
const ownerId="210e4c17-7452-4fa6-a443-fcc4eeba53d8";
function fixture(role="MANAGER",status="OPEN",options={available:true,owned:true,prior:false}) {
  let version=2;
  const writes:unknown[]=[], events:unknown[]=[], targets:unknown[]=[];
  const tx={
    member:{findUnique:()=>({id:"actor",active:true,roles:[{role}]})},
    team:{findFirst:()=>({id:teamId})},
    category:{findFirst:()=>options.available?{id:teamId}:null},
    teamMember:{findFirst:()=>options.available?{id:ownerId}:null},
    ticket:{
      findFirst:()=>({version,status,teamId,ownerId,priority:"MEDIUM",
        firstResolvedAt:options.prior?new Date(0):null,
        owner:{active:true,id:ownerId,memberId:options.owned?"actor":"other",member:{user:{name:"A"}}}}),
      updateMany:({where,data}:{where:{version:number},data:unknown})=>{
        assert.partialDeepStrictEqual(where,{workspaceId,id:ticketId});
        if(where.version!==version) return {count:0};
        version++; writes.push(data); return {count:1};
      },
    },
    activity:{create:(args:unknown)=>events.push(args)},
    sLATarget:{updateMany:(args:unknown)=>targets.push(args)},
  };
  const db={$transaction:(fn:(t:typeof tx)=>unknown)=>fn(tx)} as unknown as PrismaClient;
  const run=(body:object)=>updateTicket(db,"user",updateRequest.parse({workspaceId,ticketId,body:{expectedVersion:2,...body}}));
  return {writes,events,targets,run};
}
test("one action and expected version required",()=>{
  for(const body of [{priority:"LOW"},{expectedVersion:2},{expectedVersion:1,priority:"HIGH",status:"OPEN"}])
    assert.equal(updateRequest.safeParse({workspaceId,ticketId,body}).success,false);
});
test("assignment stays OPEN, unassignment supports null",async()=>{
  for(const id of [ownerId,null]){
    const f=fixture(); await f.run({assignment:{teamId,ownerId:id}});
    assert.partialDeepStrictEqual(f.writes[0],{teamId,ownerId:id,version:{increment:1}});
    assert.ok(!("status" in (f.writes[0] as object)));
    assert.partialDeepStrictEqual(f.events[0],{data:{visibility:"INTERNAL"}});
  }
});
test("inactive owner or category rejected",async()=>{
  const f=fixture("MANAGER","OPEN",{available:false,owned:true,prior:false});
  for(const body of [{assignment:{teamId,ownerId}},{categoryId:teamId},{status:"IN_PROGRESS"}])
    await assert.rejects(f.run(body),{status:409});
  assert.equal(f.writes.length,0);
});
test("agent cannot change priority or another agent's status",async()=>{
  await assert.rejects(fixture("AGENT").run({priority:"HIGH"}),{status:403});
  await assert.rejects(fixture("AGENT","OPEN",{available:true,owned:false,prior:false}).run({status:"IN_PROGRESS"}),{status:403});
});
test("customer cannot edit",async()=>{
  await assert.rejects(fixture("CUSTOMER").run({status:"IN_PROGRESS"}),{status:403});
});
test("first resolution completes only the pending resolution target",async()=>{
  const f=fixture("AGENT","IN_PROGRESS"); await f.run({status:"RESOLVED"});
  assert.partialDeepStrictEqual(f.targets[0],{where:{workspaceId,ticketId,kind:"RESOLUTION",completedAt:null}});
  assert.partialDeepStrictEqual(f.events[0],{data:{visibility:"PUBLIC"}});
});
test("second resolution preserves first completion",async()=>{
  const f=fixture("MANAGER","IN_PROGRESS",{available:true,owned:true,prior:true});
  await f.run({status:"RESOLVED"});
  assert.equal(f.targets.length,0); assert.ok(!("firstResolvedAt" in (f.writes[0] as object)));
});
test("legal transitions and terminal closure",async()=>{
  for(const [from,to] of [["OPEN","IN_PROGRESS"],["IN_PROGRESS","WAITING_FOR_CUSTOMER"],["WAITING_FOR_CUSTOMER","IN_PROGRESS"],["RESOLVED","IN_PROGRESS"],["RESOLVED","CLOSED"]])
    await fixture("AGENT",from).run({status:to});
  await assert.rejects(fixture().run({status:"CLOSED"}),{code:"INVALID_TRANSITION"});
  await assert.rejects(fixture("MANAGER","CLOSED").run({priority:"HIGH"}),{code:"TICKET_CLOSED"});
});
test("stale version rejects without writes",async()=>{
  const f=fixture(); await assert.rejects(f.run({priority:"HIGH",expectedVersion:1}),{code:"VERSION_CONFLICT"});
  assert.equal(f.events.length,0);
});
test("two writers sharing a version yield one activity and one conflict",async()=>{
  const f=fixture();
  const results=await Promise.allSettled([f.run({priority:"HIGH"}),f.run({priority:"LOW"})]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.ok(results.some(r=>r.status==="rejected" && r.reason.code==="VERSION_CONFLICT"));
  assert.equal(f.events.length,1); assert.equal(f.targets.length,0);
});
