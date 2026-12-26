import test from "node:test";
import assert from "node:assert/strict";
import { formats, hasExpectedSignature, mimeForName } from "../src/app/modules/attachments/attachment.formats.js";
import { CreateUploadIntentSchema as schema } from "../src/app/modules/attachments/attachment.validation.js";

const request = (ext:string,contentType:string) => schema.safeParse({
 workspaceId:"27f5f915-db65-4cf6-a76f-9905e50063a7",fileName:"Test."+ext,contentType,bytes:123,
});
test("attachment MIME and suffix allowlist",()=>{
 for(const [mime,ext] of Object.entries(formats)){
   assert.equal(request(ext.toUpperCase(),mime).success,true);
   assert.equal(request(ext,"application/octet-stream").data?.contentType,mime);
   assert.equal(hasExpectedSignature(Buffer.from([0,1,2]),mime),false);
 }
 assert.equal(mimeForName("test.jpeg"),"image/jpeg");
 assert.ok(request("jpeg","image/jpg").success);
 assert.ok(!request("txt","application/pdf").success);
 assert.ok(!request("exe","application/octet-stream").success);
});
test("plain UTF-8 and Word stream checks",()=>{
 assert.ok(hasExpectedSignature(Buffer.from("বাংলা"),"text/plain"));
 assert.ok(!hasExpectedSignature(Buffer.from([255,0]),"text/plain"));
 const doc=Buffer.alloc(1024);
 doc.write("d0cf11e0a1b11ae1","hex");
 assert.ok(!hasExpectedSignature(doc,"application/msword"));
 doc.write("WordDocument\0",640,"utf16le");
 doc.writeUInt16LE(26,704);doc[706]=2;
 assert.ok(hasExpectedSignature(doc,"application/msword"));
 assert.ok(!hasExpectedSignature(doc,"application/vnd.openxmlformats-officedocument.wordprocessingml.document"));
});
