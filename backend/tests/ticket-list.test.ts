import test from "node:test";
import assert from "node:assert/strict";
import type { Prisma, PrismaClient } from "../src/generated/prisma/client.js";
import { listRequest } from "../src/app/modules/ticket/list/validation.js";
import { listTickets } from "../src/app/modules/ticket/list/service.js";

const workspaceId = "2b2699b3-4c36-4bc8-900f-86322b9ba02e";
const id = "6f52b448-b79c-4ab0-9839-190e68bfd982";
function fixture(roles: string[], active = true) {
  let args: Prisma.TicketFindManyArgs = {};
  let counted: Prisma.TicketWhereInput | undefined;
  const tx = {
    member: {findUnique: ({where}: Prisma.MemberFindUniqueArgs) => {
      assert.deepEqual(where.workspaceId_userId, {workspaceId, userId:"caller"});
      return {id:"m", active, roles:roles.map(role => ({role}))};
    }},
    ticket: {
      count: (a: Prisma.TicketCountArgs) => { counted = a.where; return 23; },
      findMany: (a: Prisma.TicketFindManyArgs) => {
        args = a;
        assert.deepEqual(a.where, counted);
        if (!a.select?.owner) return [{id:"own"}];
        return [{owner:{id,member:{user:{name:"Ali"}}},slaTargets:[{kind:"FIRST_REPLY",dueAt:42}]},
          {owner:null,slaTargets:[]}];
      },
    },
  };
  const db = {$transaction:(fn:(client:typeof tx)=>unknown) => fn(tx)} as unknown as PrismaClient;
  return {args:()=>args, run:(query={})=>listTickets(db,"caller",listRequest.parse({workspaceId,query}))};
}
test("customer list and count share scope and never request staff data", async()=>{
  const f=fixture(["CUSTOMER"]);
  assert.deepEqual((await f.run()).meta,{page:1,pageSize:20,total:23});
  assert.equal(f.args().where?.requesterId,"m");
  assert.equal(f.args().where?.workspaceId,workspaceId);
  assert.deepEqual(Object.keys(f.args().select!),["id","ref","subject","status","priority","categoryId","version","createdAt"]);
});
test("customer cannot infer assignment or select staff view",async()=>{
  for(const query of [{ownerId:id},{teamId:id},{unassigned:"true"},{view:"staff"}])
    await assert.rejects(fixture(["CUSTOMER"]).run(query),{status:403});
});
test("agent team filter cannot remove active team membership predicate",async()=>{
  const f=fixture(["AGENT"]);
  await f.run({teamId:id,unassigned:"true"});
  assert.partialDeepStrictEqual(f.args().where,{workspaceId,teamId:id,ownerId:null,
    team:{active:true,members:{some:{workspaceId,memberId:"m",active:true}}}});
});
test("manager filters, deterministic sorting, pagination and earliest outstanding SLA",async()=>{
  const f=fixture(["MANAGER"]);
  const result=await f.run({page:"2",pageSize:"10",priority:"HIGH",status:"OPEN",categoryId:id,ownerId:id,unassigned:"false"});
  assert.partialDeepStrictEqual(f.args(),{where:{workspaceId,ownerId:id,categoryId:id,status:"OPEN",priority:"HIGH"},
    skip:10,take:10,orderBy:[{lastActivityAt:"desc"},{id:"desc"}],
    select:{slaTargets:{where:{completedAt:null},take:1,orderBy:[{dueAt:"asc"},{id:"asc"}]}}});
  assert.equal(f.args().where?.team,undefined);
  assert.deepEqual(result.data,[{owner:{id,name:"Ali"},nearestPendingDeadline:{kind:"FIRST_REPLY",dueAt:42}},
    {owner:null,nearestPendingDeadline:null}]);
});
test("dual roles use customer scope until staff view is requested",async()=>{
  const f=fixture(["AGENT","CUSTOMER"]);
  await f.run(); assert.equal(f.args().where?.requesterId,"m");
  await f.run({view:"staff"}); assert.ok(f.args().where?.team);
});
test("inactive or admin-only membership cannot read tickets",async()=>{
  await assert.rejects(fixture(["MANAGER"],false).run(),{status:404});
  await assert.rejects(fixture(["WORKSPACE_ADMIN"]).run(),{status:403});
});
test("invalid values, conflicting filters and duplicate query strings fail validation",()=>{
  for(const query of [{page:"0"},{pageSize:"101"},{status:"INVALID"},{priority:"low"},{q:["a","b"]},
    {unassigned:"yes"},{ownerId:id,unassigned:"true"},{workspaceId:id},{categoryId:"bad"}])
    assert.throws(()=>listRequest.parse({workspaceId,query}));
});
test("literal subject or reference search preserves scope",async()=>{
  const f=fixture(["CUSTOMER"]); await f.run({q:" 50% "});
  const filter={contains:"50\\%",mode:"insensitive"};
  assert.deepEqual(f.args().where?.OR,[{ref:filter},{subject:filter}]);
  assert.equal(f.args().where?.requesterId,"m");
});
