import { isUtf8 } from "node:buffer";

export const formats = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "text/plain": "txt",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
} as const;

export function mimeForName(name: string) {
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase();
  if (ext === "jpeg") return "image/jpeg";
  return Object.entries(formats).find(([, suffix]) => suffix === ext)?.[0];
}

export function normalizeMime(type: string, name: string) {
  const mime = type.split(";")[0]?.trim().toLowerCase();
  if (mime === "image/jpg") return "image/jpeg";
  if (!mime || mime === "application/octet-stream") return mimeForName(name) ?? "application/octet-stream";
  return mime;
}

// Inspect the ZIP directory without decompressing untrusted documents.
function isWordPackage(b: Buffer) {
  if (b.length < 22 || b.readUInt32LE(0) !== 0x04034b50) return false;
  const end = b.lastIndexOf(Buffer.from("504b0506", "hex"));
  if (end < 0 || end + 22 > b.length || end + 22 + b.readUInt16LE(end + 20) !== b.length) return false;
  let p = b.readUInt32LE(end + 16);
  if (p + b.readUInt32LE(end + 12) !== end) return false;
  const needed = new Set(["[Content_Types].xml", "_rels/.rels", "word/document.xml"]);
  const count = b.readUInt16LE(end + 10);
  for (let i=0; i<count; i++) {
    if (p + 46 > end || b.readUInt32LE(p) !== 0x02014b50) return false;
    const n = b.readUInt16LE(p + 28);
    const name = b.toString("utf8", p + 46, p + 46 + n);
    if (/vbaProject\.bin$/i.test(name)) return false;
    const local = b.readUInt32LE(p + 42);
    if (local + 30 + n > end || b.readUInt32LE(local) !== 0x04034b50 ||
        b.readUInt16LE(local + 26) !== n || b.toString("utf8",local+30,local+30+n) !== name) return false;
    needed.delete(name);
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return p === end && needed.size === 0;
}

export function hasExpectedSignature(b: Buffer, mime: string): boolean {
  switch (mime) {
    case "application/pdf": return b.subarray(0,5).equals(Buffer.from("%PDF-"));
    case "image/png": return b.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex"));
    case "image/jpeg": return b[0]===255 && b[1]===216 && b[2]===255;
    case "image/webp": return b.length >= 20 && b.toString("latin1",0,4)==="RIFF" &&
      b.readUInt32LE(4) + 8 === b.length && b.toString("latin1",8,12)==="WEBP" &&
      ["VP8 ","VP8L","VP8X"].includes(b.toString("latin1",12,16));
    case "text/plain": return b.length > 0 && isUtf8(b) && !b.includes(0);
    case "application/msword": {
      if (b.length < 1024 || !b.subarray(0,8).equals(Buffer.from("d0cf11e0a1b11ae1","hex"))) return false;
      const stream = Buffer.from("WordDocument\0","utf16le");
      for (let i=512; i+128<=b.length; i+=128) {
        if (b[i+66]===2 && b.readUInt16LE(i+64)===stream.length && b.subarray(i,i+stream.length).equals(stream)) return true;
      }
      return false;
    }
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": return isWordPackage(b);
    default: return false;
  }
}
