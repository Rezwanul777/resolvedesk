import "dotenv/config";
import {setTimeout as wait} from "node:timers/promises";
import {prisma} from "./app/lib/prisma.js";
import {processOne} from "./app/modules/ai/jobs.js";
import {mode} from "./app/modules/ai/provider.js";
let run=true;
process.on("SIGTERM",()=>{run=false});
process.on("SIGINT",()=>{run=false});
console.log("AI worker",mode());
try{
 while(run){
  try{if(!await processOne())await wait(1500)}
  catch{console.error("AI worker unavailable. Check DB migration and connectivity.");await wait(5000)}
 }
}finally{await prisma.$disconnect()}
