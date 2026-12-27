import "dotenv/config";
import { setTimeout as wait } from "node:timers/promises";
import { prisma } from "./app/lib/prisma.js";
import { processSlaJob } from "./app/modules/sla/jobs.js";

let running = true;
process.on("SIGTERM",()=>{ running=false });
process.on("SIGINT",()=>{ running=false });
console.log("SLA worker started");
try {
  while (running) {
    try { if (!await processSlaJob()) await wait(1500); }
    catch (error) {
      console.error("SLA job rolled back. Retrying.",(error as {code?:string}).code);
      await wait(5000);
    }
  }
} finally { await prisma.$disconnect(); }
