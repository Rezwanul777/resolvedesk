import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {stripTypeScriptTypes} from "node:module";
import {config} from "dotenv";
config({quiet:true});
const origin=new URL(process.env.APP_ORIGIN||"http://localhost:3000");
if(!["localhost","127.0.0.1"].includes(origin.hostname)||origin.protocol!=="http:") throw Error("Use the frontend helper directly for non-local APP_ORIGIN.");
const api="http://"+origin.hostname+":"+Number(process.env.PORT||5001);
const files=new Map([
  ["/",(await readFile("tools/socket-demo.html","utf8")).replace("API_ORIGIN",api)],
  ["/live.js",stripTypeScriptTypes(await readFile("src/client/live-ticket.ts","utf8")).replace('"socket.io-client"','"/io.js"')],
  ["/io.js",await readFile("node_modules/socket.io-client/dist/socket.io.esm.min.js")]
]);
const server=createServer((req,res)=>{
  if(req.headers.host!==origin.host||!files.has(req.url)||req.method!=="GET")return res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":req.url==="/"?"text/html; charset=utf-8":"text/javascript","Cache-Control":"no-store",
    "Content-Security-Policy":"default-src 'self'; object-src 'none'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; connect-src "+api+" "+api.replace("http:","ws:")});
  res.end(files.get(req.url));
});
server.listen(Number(origin.port||80),origin.hostname,()=>console.log("Open two tabs at "+origin.origin));
