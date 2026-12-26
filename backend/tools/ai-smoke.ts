import "dotenv/config";
import {classify,embed,mode,ProviderFailure} from "../src/app/modules/ai/provider.js";
const delivery="06dce51c-2184-47de-97dc-1d5e89826812";
try{
 const answer=await classify("My parcel has not arrived. Please check delivery.",[
  {id:delivery,name:"Delivery"},{id:"68dbcfdd-707d-445e-a1d9-46c840111a6c",name:"Billing"}]);
 console.log(mode(),"Classification",answer.kind,answer.kind==="SUGGESTED"&&answer.categoryId===delivery?"Delivery":"review needed");
 const v=await embed("My parcel has not arrived.");
 console.log(mode(),"Embedding dimensions",v.length);
}catch(e){console.error(e instanceof ProviderFailure?e.code:"Check provider response and configuration");process.exitCode=1}
