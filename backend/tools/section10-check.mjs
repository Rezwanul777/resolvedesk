import "dotenv/config";
import pg from "pg";
import fs from "node:fs";
const name="20261223125600_supporting_features";
const sql=fs.readFileSync("prisma/migrations/"+name+"/migration.sql","utf8");
const expect=new Map([["Workspace",["csatCount","csatAverage","csatSum"]]]);
for(const [,table,columns] of sql.matchAll(/CREATE TABLE "([^"]+)" \(([\s\S]+?)\n\);/g)){
  expect.set(table,Array.from(columns.matchAll(/^\s*"([^"]+)" /gm),m=>m[1]));
}
async function check(url){
 const schema=new URL(url).searchParams.get("schema")||"public";
 const client=new pg.Client({connectionString:url,connectionTimeoutMillis:10000});
 try{
  await client.connect();
  const query=async(q,p)=>(await client.query(q,p)).rows;
  await query("BEGIN READ ONLY");
  const cols=await query("SELECT table_name,column_name,udt_name FROM information_schema.columns WHERE table_schema=$1",[schema]);
  const has=(t,c)=>cols.some(r=>r.table_name===t&&r.column_name===c);
  for(const [table,field] of [["User","id"],["AuditLog","userId"],["Member","userId"]]){
    if(!cols.some(c=>c.table_name===table && c.column_name===field && c.udt_name==="uuid"))
      return "STOP: expected UUID column "+table+"."+field+". Have the team check the identity schema.";
  }
  if(!has("_prisma_migrations","migration_name"))return "STOP: migration history missing";
  const rows=await query('SELECT migration_name,finished_at FROM "'+schema.replaceAll('"','""')+'"."_prisma_migrations" WHERE rolled_back_at IS NULL');
  if(rows.some(r=>!r.finished_at))return "STOP: unfinished migration";
  const done=new Set(rows.map(r=>r.migration_name));
  const pending=fs.readdirSync('prisma/migrations',{withFileTypes:true}).filter(f=>f.isDirectory()&&!done.has(f.name)).map(f=>f.name);
  const missing=[],found=[];
  for(const [t,fields] of expect)for(const field of fields)(has(t,field)?found:missing).push(t+"."+field);
  if(!pending.length&&!missing.length)return "READY";
  if(pending.length===1&&pending[0]===name&&!found.length){
    const types=await query("SELECT typname FROM pg_type JOIN pg_namespace n ON n.oid=typnamespace WHERE n.nspname=$1 AND typname=ANY($2)",[schema,["ArticlePublicationState","NotificationType","AttachmentStorageType"]]);
    if(!types.length&&["Message","Member","Ticket","Workspace","Category"].every(t=>has(t,"id")))return "PENDING_SECTION10_ONLY";
  }
  return "STOP: verify schema and migration history. Pending "+pending.join(", ")+"; missing columns "+missing.slice(0,8).join(", ");
 }finally{await client.end();}
}
try{
 const urls=[...new Set([process.env.DATABASE_URL?.trim(),process.env.DIRECT_URL?.trim()].filter(Boolean))];
 if(!process.env.DATABASE_URL||!urls.length)throw Error();
 const results=await Promise.all(urls.map(check));
 const result=results.every(r=>r===results[0])?results[0]:"STOP: runtime and migration connections differ in schema state";
 console.log(result);
 if(result.startsWith("STOP"))process.exitCode=1;
}catch(e){console.error("STOP: database check failed",e.code||"Check local .env and connectivity");process.exitCode=1;}
