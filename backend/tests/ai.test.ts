import test from "node:test";
import assert from "node:assert/strict";
import {mask,conflict,cosine,embed,classify,parseAnswer,ProviderFailure} from "../src/app/modules/ai/provider.js";
const categories=[{id:"c062437b-a8ac-4765-ab91-03fe92d00ec7",name:"Delivery"}];
test("mask identifiers before provider call",()=>{
 assert.doesNotMatch(mask("order #BD-1234 test@example.org 01712123456 otp:9876 https://example.org"),/BD-1234|example|9876|01712/);
});
test("exclude conflicting order references",()=>{
 assert.ok(conflict("order ABC-111","Order #ABC-112"));
 assert.ok(!conflict("order ABC-111","order #abc-111"));
});
test("reject malformed classifications and unknown IDs",()=>{
 assert.throws(()=>parseAnswer("oops",categories));
 assert.equal(parseAnswer(JSON.stringify({kind:"SUGGESTED",categoryId:categories[0]!.id,reason:"test"}),[]).kind,"NEEDS_REVIEW");
});
test("fake mode works offline",async()=>{
 process.env.AI_PROVIDER="fake";
 assert.equal((await classify("missing parcel",categories)).kind,"SUGGESTED");
 assert.equal((await classify("unsure",categories)).kind,"NEEDS_REVIEW");
 const v=await embed("Missing parcel");assert.ok(cosine(v,v)>.99);
});
test("Gemini adapter handles timeouts, invalid JSON, and quota errors without a real API key",async()=>{
 const saved=global.fetch;
 process.env.AI_PROVIDER="gemini";process.env.AI_DEMO_ONLY="true";process.env.GEMINI_API_KEY="mock";
 try{
  global.fetch=async()=>{throw new Error("timeout")};
  await assert.rejects(embed("test"),(e:ProviderFailure)=>e.retry);
  global.fetch=async()=>new Response("bad");
  await assert.rejects(classify("test",categories),/BAD_JSON/);
  global.fetch=async()=>new Response("",{status:429});
  await assert.rejects(embed("test"),/GEMINI_429/);
  global.fetch=async()=>Response.json({embedding:{values:Array(768).fill(.02)}});
  assert.equal((await embed("parcel")).length,768);
  global.fetch=async()=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify({kind:"SUGGESTED",categoryId:categories[0]!.id,reason:"Parcel issue"})}]}}]});
  assert.equal((await classify("parcel",categories)).kind,"SUGGESTED");
 }finally{global.fetch=saved;process.env.AI_PROVIDER="fake"}
});
