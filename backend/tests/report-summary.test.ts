import test from "node:test";
import assert from "node:assert/strict";
import type { Prisma, PrismaClient } from "../src/generated/prisma/client.js";
import { accumulator,dateRange,reportRequest,summary } from "../src/app/modules/reports/service.js";

const workspaceId="2b2699b3-4c36-4bc8-900f-86322b9ba02e";
const id="6f52b448-b79c-4ab0-9839-190e68bfd982";
const now=new Date("2026-12-24T19:00:00Z");
const at=(m:number)=>new Date(m*60000);
const base={createdAt:at(0),status:"OPEN",firstResolvedAt:null,slaTargets:[]};
test("Dhaka seven local dates include today",()=>{
  const range=dateRange("Asia/Dhaka",{},now);
  assert.equal(range.from,"2026-12-19"); assert.equal(range.to,"2026-12-25");
  assert.equal(range.createdAt.gte.toISOString(),"2026-12-18T18:00:00.000Z");
  assert.equal(range.createdAt.lt.toISOString(),"2026-12-25T18:00:00.000Z");
});
test("DST spring and autumn boundaries",()=>{
  for(const [day,hours] of [["2026-03-08",23],["2026-11-01",25]] as const){
    const {gte,lt}=dateRange("America/New_York",{from:day,to:day},now).createdAt;
    assert.equal(+lt-+gte,hours*3600000);
  }
});
test("invalid filters or reversed date range",()=>{
  for(const query of [{from:"2026-02-29"},{ownerId:"bad"},{workspaceId}])
    assert.throws(()=>reportRequest.parse({workspaceId,query}));
  assert.throws(()=>dateRange("UTC",{from:"2026-12-25",to:"2026-12-24"},now));
});
test("empty dashboard distinguishes zero from missing averages",()=>{
  assert.deepEqual(accumulator(now).result(),{volume:0,backlog:0,avgFirstReplyMinutes:null,
    avgResolutionMinutes:null,slaMet:0,slaEligible:0,slaCompliancePct:null,csatAverage:null,csatCount:0});
});
test("RD-1042 late reply, on-time resolution, separate denominators",()=>{
  const stats=accumulator(now);
  stats.add({...base,status:"RESOLVED",firstResolvedAt:at(420),slaTargets:[
    {kind:"FIRST_REPLY",dueAt:at(240),completedAt:at(250)},
    {kind:"RESOLUTION",dueAt:at(1440),completedAt:at(420)}]});
  assert.partialDeepStrictEqual(stats.result(),{avgFirstReplyMinutes:250,avgResolutionMinutes:420,
    slaMet:1,slaEligible:2,slaCompliancePct:50});
  stats.add({...base,slaTargets:[{kind:"FIRST_REPLY",dueAt:at(10),completedAt:at(10)}]});
  assert.partialDeepStrictEqual(stats.result(),{avgFirstReplyMinutes:130,avgResolutionMinutes:420,slaMet:2});
});
test("overdue pending target counted once, future pending excluded",()=>{
  const stats=accumulator(at(100));
  stats.add({...base,slaTargets:[{kind:"FIRST_REPLY",dueAt:at(90),completedAt:null},
    {kind:"RESOLUTION",dueAt:at(120),completedAt:null}]});
  assert.partialDeepStrictEqual(stats.result(),{slaEligible:1,slaMet:0,slaCompliancePct:0});
});
test("backlog includes waiting and reopened tickets",()=>{
  const stats=accumulator(now);
  for(const status of ["OPEN","IN_PROGRESS","WAITING_FOR_CUSTOMER","RESOLVED","CLOSED"])
    stats.add({...base,status});
  assert.partialDeepStrictEqual(stats.result(),{volume:5,backlog:3});
});
function fixture(role="MANAGER",available=true,active=true) {
  let filter:Prisma.TicketWhereInput|undefined;
  const tx={
    member:{findUnique:()=>({active,roles:[{role}],workspace:{timeZone:"Asia/Dhaka"}})},
    ticket:{findMany:(args:Prisma.TicketFindManyArgs)=>{filter=args.where;return [{...base,id}];}},
    $queryRaw:(sql:TemplateStringsArray,...params:unknown[])=>{
      if(sql.join("").includes("pg_attribute")) return available?[{attname:"ticketId"},{attname:"stars"}]:[];
      assert.deepEqual(params,[workspaceId,[id],false]);
      return [{stars:4}];
    },
  };
  const db={$transaction:(fn:(t:typeof tx)=>unknown)=>fn(tx)} as unknown as PrismaClient;
  return {filter:()=>filter,run:()=>summary(db,"caller",{workspaceId,query:{teamId:id,ownerId:id}},now)};
}
test("workspace manager only",async()=>{
  for(const role of ["AGENT","CUSTOMER","WORKSPACE_ADMIN"])
    await assert.rejects(fixture(role).run(),{status:403});
  await assert.rejects(fixture("MANAGER",true,false).run(),{status:404});
});
test("current assignment scope and rating",async()=>{
  const f=fixture(); const result=await f.run();
  assert.partialDeepStrictEqual(f.filter(),{workspaceId,teamId:id,ownerId:id});
  assert.partialDeepStrictEqual(result.data,{csatAverage:4,csatCount:1});
  assert.equal(result.meta.csatAvailable,true);
});
test("missing feedback table explicitly flagged",async()=>{
  const result=await fixture("MANAGER",false).run();
  assert.equal(result.meta.csatAvailable,false);
  assert.partialDeepStrictEqual(result.data,{csatAverage:null,csatCount:0});
});
