import test from "node:test";
import assert from "node:assert/strict";
import type { Prisma, PrismaClient } from "../src/generated/prisma/client.js";
import { detailRequest, ticketDetail } from "../src/app/modules/ticket/detail/service.js";
const workspaceId = "2b2699b3-4c36-4bc8-900f-86322b9ba02e";
const ticketId = "6f52b448-b79c-4ab0-9839-190e68bfd982";
function fixture(roles: string[], found=true, active=true) {
  let args: Prisma.TicketFindFirstArgs = {};
  const tx = {
    member: {findUnique: () => ({id:"m",active,roles:roles.map(role=>({role}))})},
    ticket: {findFirst: (a:Prisma.TicketFindFirstArgs) => {
      args=a;
      if (!found) return null;
      const row={id:ticketId,version:3};
      return a.select?.owner ? {...row,owner:{id:"tm",member:{user:{name:"Ali"}}}} : row;
    }},
  };
  const db = {$transaction:(fn:(client:typeof tx)=>unknown)=>fn(tx)} as unknown as PrismaClient;
  return {args:()=>args, run:(query={})=>ticketDetail(db,"u",detailRequest.parse({workspaceId,ticketId,query}))};
}
test("customer scope and safe projection",async()=>{
  const f=fixture(["CUSTOMER"]);
  assert.equal((await f.run()).version,3);
  assert.deepEqual(f.args().where,{workspaceId,id:ticketId,requesterId:"m"});
  assert.equal(f.args().select?.version,true);
  for(const field of ["owner","team","teamId","messages","activities","slaTargets","requesterId"])
    assert.ok(!(field in f.args().select!));
});
test("agent requires active team and active membership",async()=>{
  const f=fixture(["AGENT"]); await f.run();
  assert.deepEqual(f.args().where,{workspaceId,id:ticketId,team:{active:true,members:{some:{active:true,workspaceId,memberId:"m"}}}});
});
test("manager scope and owner projection",async()=>{
  const f=fixture(["MANAGER"]);
  assert.partialDeepStrictEqual(await f.run(),{owner:{id:"tm",name:"Ali"}});
  assert.deepEqual(f.args().where,{workspaceId,id:ticketId});
  assert.ok(f.args().select?.slaTargets);
  assert.equal(f.args().select?.messages,undefined);
});
test("unknown or invisible ticket is 404",async()=>{
  for(const role of ["MANAGER","AGENT","CUSTOMER"])
    await assert.rejects(fixture([role],false).run(),{status:404,code:"TICKET_NOT_FOUND"});
});
test("dual roles default to customer",async()=>{
  const f=fixture(["CUSTOMER","AGENT"]); await f.run();
  assert.equal(f.args().where?.requesterId,"m");
  await f.run({view:"staff"}); assert.ok(f.args().where?.team);
});
test("inactive, admin-only and unauthorized staff view",async()=>{
  await assert.rejects(fixture(["MANAGER"],true,false).run(),{status:404});
  await assert.rejects(fixture(["WORKSPACE_ADMIN"]).run(),{status:403});
  await assert.rejects(fixture(["CUSTOMER"]).run({view:"staff"}),{status:403});
});
test("rejects reference instead of uuid and unsupported query",()=>{
  assert.throws(()=>detailRequest.parse({workspaceId,ticketId:"ABC-00001",query:{}}));
  assert.throws(()=>detailRequest.parse({workspaceId,ticketId,query:{include:"messages"}}));
});
