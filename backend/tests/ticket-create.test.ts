import test from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client.js";
import { createTicket } from "../src/app/modules/ticket/create/service.js";
import { createRequest } from "../src/app/modules/ticket/create/validation.js";

const input = createRequest.parse({
  workspaceId: "2b2699b3-4c36-4bc8-900f-86322b9ba02e", key: "example-1",
  body: { subject: "Parcel missing", description: "My parcel has not arrived.",
    categoryId: "6f52b448-b79c-4ab0-9839-190e68bfd982", requestedUrgency: "HIGH" },
});
function fixture(role = "CUSTOMER", routeTeamId: string | null = "queue") {
  let row: {requestHash: string; responseSnapshot?: unknown} | null = null;
  const writes: Record<string, unknown[]> = {};
  const record = (name: string) => ({data}: {data: unknown}) => {
    (writes[name] ??= []).push(data);
  };
  const tx = {
    member: {findUnique: () => ({ id: "customer", active: true, roles: [{role}] })},
    ticketSubmission: {
      findUnique: () => row,
      create: ({data}: {data: {requestHash: string}}) => { row = data; return {id: "s"}; },
      update: ({data}: {data: object}) => Object.assign(row!, data),
    },
    category: {findUnique: () => ({active:true, routeTeamId, workspace:{defaultTeamId:"default"}})},
    team: {findFirst: () => ({active:true})},
    sLAPolicy: {findUnique: () => ({id:"p",replyMinutes:240,resolveMinutes:1440,warnBeforeMinutes:30})},
    workspace: {update: () => ({slug:"desk",ticketCounter:1})},
    ticket: {create: (args: {data: {priority:string}}) => {
      record("ticket")(args);
      return {id:"t", priority:args.data.priority, createdAt:new Date(0), lastActivityAt:new Date(0)};
    }},
    message: {create: record("message")}, activity: {create:record("activity")},
    sLATarget: {createMany:record("targets")},
  };
  const db = { $transaction: (work: (tx:unknown)=>unknown) => work(tx) } as unknown as PrismaClient;
  return { db, writes, tx };
}
test("rejects missing key, invalid description and customer-supplied routing", () => {
  assert.throws(() => createRequest.parse({...input,key:""}));
  for (const extra of [{description:"short"},{teamId:"override"},{priority:"URGENT"}]) {
    assert.throws(() => createRequest.parse({...input,body:{...input.body,...extra}}));
  }
});
test("staff-only membership cannot submit", async () => {
  const {db,writes} = fixture("AGENT");
  await assert.rejects(createTicket(db,"u",input),{status:403});
  assert.deepEqual(writes,{});
});
test("creates a public message, activity and two deadlines with MEDIUM policy", async () => {
  const {db,writes} = fixture();
  await createTicket(db,"u",input);
  assert.partialDeepStrictEqual(writes.ticket?.[0],{priority:"MEDIUM",requestedUrgency:"HIGH",teamId:"queue",ref:"DESK-00001"});
  assert.partialDeepStrictEqual(writes.message?.[0],{visibility:"PUBLIC",isInitial:true});
  assert.partialDeepStrictEqual(writes.activity?.[0],{action:"TICKET_CREATED"});
  assert.partialDeepStrictEqual(writes.targets?.[0],[
    {kind:"FIRST_REPLY",dueAt:new Date(240*60000),warnAt:new Date(210*60000)},
    {kind:"RESOLUTION",dueAt:new Date(1440*60000),warnAt:new Date(1410*60000)},
  ]);
});
test("fallback queue and retry without duplicate writes", async () => {
  const {db,writes} = fixture("CUSTOMER",null);
  const first = await createTicket(db,"u",input);
  assert.deepEqual(await createTicket(db,"u",input),first);
  assert.equal(writes.ticket?.length,1);
  assert.partialDeepStrictEqual(writes.ticket[0],{teamId:"default"});
  await assert.rejects(createTicket(db,"u",{...input,body:{...input.body,subject:"Changed"}}),{status:409});
});
test("concurrent unique violation re-reads the winning snapshot", async () => {
  const {db,tx} = fixture();
  const first = await createTicket(db,"u",input);
  const read = tx.ticketSubmission.findUnique;
  let calls = 0;
  tx.ticketSubmission.findUnique = () => calls++ ? read() : null;
  tx.ticketSubmission.create = () => { throw {code:"P2002"}; };
  assert.deepEqual(await createTicket(db,"u",input),first);
});
test("unavailable team prevents ticket creation", async () => {
  const {db,tx,writes} = fixture();
  tx.team.findFirst = () => null as never;
  await assert.rejects(createTicket(db,"u",input),{status:409});
  assert.equal(writes.ticket,undefined);
});
