import test from "node:test";
import assert from "node:assert/strict";
import type { Prisma, PrismaClient } from "../src/generated/prisma/client.js";
import { messageRequest, listMessages } from "../src/app/modules/ticket/messages/service.js";
const id = (n:number) => "00000000-0000-4000-8000-" + String(n).padStart(12,"0");
const workspaceId=id(101), ticketId=id(102);
function fixture(roles=["CUSTOMER"],visible=true) {
  let args: Prisma.MessageFindManyArgs = {};
  let ticket: Prisma.TicketWhereInput | undefined;
  const messages=Array.from({length:55},(_,i)=>({
    id:id(i+1), ticketId, visibility:i===53?"INTERNAL":"PUBLIC", createdAt:new Date(0),
    body:"Test", author:{user:{name:"Ali"}},
  }));
  const tx={
    member:{findUnique:()=>({id:"m",active:true,roles:roles.map(role=>({role}))})},
    ticket:{findFirst:(a:Prisma.TicketFindFirstArgs)=>{ticket=a.where;return visible?{id:ticketId}:null;}},
    message:{
      findFirst:({where}:Prisma.MessageFindFirstArgs)=>messages.find(m=>m.id===where?.id &&
        (!where.visibility || m.visibility===where.visibility)),
      findMany:(a:Prisma.MessageFindManyArgs)=>{
        args=a;
        const rows=messages.filter(m=>!a.where?.visibility||m.visibility===a.where.visibility);
        if(Array.isArray(a.orderBy)&&a.orderBy[1]?.id==="desc") rows.reverse();
        const start=a.cursor?rows.findIndex(m=>m.id===a.cursor?.id)+(a.skip??0):0;
        return rows.slice(start,start+a.take!);
      },
    },
  };
  const db={$transaction:(fn:(t:typeof tx)=>unknown)=>fn(tx)} as unknown as PrismaClient;
  return {args:()=>args,ticket:()=>ticket,run:(query={})=>listMessages(db,"u",messageRequest.parse({workspaceId,ticketId,query}))};
}
test("latest 50 visible messages in chronological order",async()=>{
  const f=fixture(); const page=await f.run();
  assert.deepEqual(f.ticket(),{workspaceId,id:ticketId,requesterId:"m"});
  assert.deepEqual(f.args().where,{workspaceId,ticketId,visibility:"PUBLIC"});
  assert.deepEqual(f.args().orderBy,[{createdAt:"desc"},{id:"desc"}]);
  assert.equal(page.data.length,50);
  assert.equal(page.data[0]?.id,id(5));
  assert.equal(page.data.at(-1)?.id,id(55));
  assert.equal(page.meta.nextCursor,id(5));
  assert.ok(page.data.every(m=>m.visibility==="PUBLIC" && m.authorName==="Ali" && !("author" in m)));
});
test("older history excludes anchor and ends with null",async()=>{
  const page=await fixture().run({cursor:id(5)});
  assert.deepEqual(page.data.map(m=>m.id),[1,2,3,4].map(id));
  assert.equal(page.meta.nextCursor,null);
});
test("reconnect catches up without duplicates across internal note",async()=>{
  const f=fixture();
  const first=await f.run({after:id(51),limit:"2"});
  assert.deepEqual(f.args().orderBy,[{createdAt:"asc"},{id:"asc"}]);
  assert.equal(first.meta.nextCursor,id(53));
  const second=await f.run({after:first.meta.nextCursor,limit:"2"});
  assert.deepEqual([...first.data,...second.data].map(m=>m.id),[52,53,55].map(id));
  assert.equal(second.meta.nextCursor,null);
  assert.deepEqual((await f.run({after:id(55)})).data,[]);
});
test("hidden or unknown cursor rejected",async()=>{
  for(const q of [{cursor:id(54)},{after:id(54)},{cursor:id(999)}])
    await assert.rejects(fixture().run(q),{status:400,code:"INVALID_CURSOR"});
});
test("manager sees internal notes",async()=>{
  const f=fixture(["MANAGER"]); const page=await f.run({limit:"2"});
  assert.deepEqual(f.ticket(),{workspaceId,id:ticketId});
  assert.equal(page.data[0]?.visibility,"INTERNAL");
});
test("agent needs active team and dual roles default to customer",async()=>{
  const f=fixture(["AGENT","CUSTOMER"]); await f.run(); assert.equal(f.args().where?.visibility,"PUBLIC");
  await f.run({view:"staff"});
  assert.deepEqual(f.ticket()?.team,{active:true,members:{some:{workspaceId,memberId:"m",active:true}}});
});
test("invisible ticket and unauthorized view",async()=>{
  await assert.rejects(fixture(["AGENT"],false).run({after:id(99)}),{status:404});
  await assert.rejects(fixture().run({view:"staff"}),{status:403});
});
test("invalid query combinations and limits",()=>{
  for(const query of [{cursor:id(1),after:id(2)},{limit:"0"},{limit:"101"},{after:"bad"},{visibility:"INTERNAL"}])
    assert.throws(()=>messageRequest.parse({workspaceId,ticketId,query}));
});
