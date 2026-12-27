import test from "node:test";
import assert from "node:assert/strict";
import { slaStatus, nextPriority } from "../src/app/modules/sla/clock.js";

const t={warnAt:new Date(100),dueAt:new Date(200),completedAt:null};
test("Warning starts at warnAt, breach strictly after dueAt",()=>{
  assert.equal(slaStatus(t,new Date(99)),"RUNNING");
  assert.equal(slaStatus(t,new Date(100)),"WARNING");
  assert.equal(slaStatus(t,new Date(200)),"WARNING");
  assert.equal(slaStatus(t,new Date(201)),"BREACHED");
});
test("A late worker uses completion time",()=>{
  assert.equal(slaStatus({...t,completedAt:new Date(200)},new Date(300)),"MET");
  assert.equal(slaStatus({...t,completedAt:new Date(201)},new Date(300)),"BREACHED");
});
test("Raise priority by one, capped at URGENT",()=>{
  assert.equal(nextPriority("LOW"),"MEDIUM");
  assert.equal(nextPriority("MEDIUM"),"HIGH");
  assert.equal(nextPriority("HIGH"),"URGENT");
  assert.equal(nextPriority("URGENT"),"URGENT");
});
