import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app.js";
import { prisma } from "../src/app/lib/prisma.js";
import { jwtUtils } from "../src/app/utils/jwt.js";
import { replaceMemberRolesSchema } from "../src/app/modules/workspace/workspace.validation.js";

test("Workspace routes and authorization", async t => {
  const workspaceId = randomUUID();
  const actor = {userId:randomUUID(),name:"Test",email:"example@example.test",role:"ADMIN"};
  const previous = process.env.JWT_ACCESS_SECRET;
  const secret = randomUUID();
  process.env.JWT_ACCESS_SECRET = secret;
  t.after(()=>{if(previous===undefined) delete process.env.JWT_ACCESS_SECRET; else process.env.JWT_ACCESS_SECRET=previous;});
  const token = jwtUtils.createToken(actor,secret,"2m");
  let manager = false;
  Object.assign(prisma.user,{findUnique:async()=>({...actor,id:actor.userId,status:"ACTIVE",emailVerified:true})});
  Object.assign(prisma.workspace,{findUnique:async()=>({id:workspaceId})});
  Object.assign(prisma.member,{findUnique:async()=>({id:randomUUID(),active:true,roles:[{role:manager?"MANAGER":"CUSTOMER"}]})});
  Object.assign(prisma.escalationRecipient,{findMany:async()=>[]});
  const app=createApp({config:{APP_ORIGIN:"http://localhost:3000"},database:{async check(){return "up";},async close(){}}});
  const server=createServer(app);
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  t.after(()=>{server.closeAllConnections();server.close();});
  const addr=server.address();
  assert.ok(addr && typeof addr!=="string");
  const url="http://127.0.0.1:"+addr.port+"/api/v1/workspaces";
  const headers={Authorization:"Bearer "+token};
  await t.test("create route requires authentication",async()=>{
    assert.equal((await fetch(url,{method:"POST"})).status,401);
  });
  await t.test("invalid nested workspace UUID returns 400",async()=>{
    assert.equal((await fetch(url+"/bad/settings",{headers})).status,400);
  });
  await t.test("global admin cannot bypass customer scope",async()=>{
    assert.equal((await fetch(url+"/"+workspaceId+"/settings",{headers})).status,403);
  });
  await t.test("manager receives settings through parent workspaceId",async()=>{
    manager=true;
    const response=await fetch(url+"/"+workspaceId+"/settings",{headers});
    assert.equal(response.status,200);
    assert.equal((await response.json() as {data:{id:string}}).data.id,workspaceId);
  });
  await t.test("global ADMIN is not assignable as a workspace role",()=>{
    assert.equal(replaceMemberRolesSchema.safeParse({roles:["ADMIN"]}).success,false);
    assert.equal(replaceMemberRolesSchema.safeParse({roles:["MANAGER","AGENT"]}).success,true);
  });
});
