import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Readable } from "node:stream";
import type { UploadApiResponse } from "cloudinary";
import { AttachmentStorageType } from "../../../generated/prisma/enums.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { cloudinary } from "../../lib/cloudinary.js";
import { prisma } from "../../lib/prisma.js";
import type { Actor as RequestUser } from "../shared/workspace-access.js";
import { AppError } from "../../utils/app-error.js";
import { isStaff } from "../shared/workspace-access.js";
import { readScope } from "../ticket/read-access.js";
import { MAX_ATTACHMENT_BYTES, type CreateUploadIntentInput } from "./attachment.validation.js";
import config from "../../config/index.js";

const UPLOAD_TTL_MS = 15 * 60 * 1000;
const DOWNLOAD_TTL_MS = 5 * 60 * 1000;
const MAX_CLEANUP_BATCH = 100;
import {formats as MIME_TO_FORMAT, hasExpectedSignature, normalizeMime} from "./attachment.formats.js";

type UploadContentInput = {
  actor: RequestUser;
  uploadId: string;
  expiresAt: unknown;
  token: unknown;
  contentType: string | undefined;
  body: unknown;
};

function assertStorageConfigured(): void {
  const credentials = cloudinary.config();
  if (!credentials.cloud_name || !credentials.api_key || !credentials.api_secret) {
    throw new AppError(503, "FILE_STORAGE_UNAVAILABLE", "Private file storage is not configured.");
  }
}

function signatureFor(uploadId: string, expiresAt: number): string {
  return createHmac("sha256", config.jwt_access_secret)
    .update(`${uploadId}.${expiresAt}`)
    .digest("hex");
}

function verifySignature(uploadId: string, expiresAt: number, token: unknown): boolean {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return false;
  const expected = Buffer.from(signatureFor(uploadId, expiresAt), "hex");
  const actual = Buffer.from(token, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function resourceTypeFor(contentType: string): AttachmentStorageType {
  return contentType.startsWith("image/")
    ? AttachmentStorageType.IMAGE
    : AttachmentStorageType.RAW;
}

function cloudinaryResourceType(resourceType: AttachmentStorageType): "raw" | "image" {
  return resourceType === AttachmentStorageType.RAW ? "raw" : "image";
}

function rawFileExtension(fileName: string): string {
  return /\.([a-zA-Z0-9]{1,16})$/.exec(fileName)?.[1]?.toLowerCase() ?? "bin";
}

function uploadToCloudinary(
  buffer: Buffer,
  publicId: string,
  contentType: string,
  fileName: string,
): Promise<UploadApiResponse> {
  const storageType = resourceTypeFor(contentType);
  const resourceType = cloudinaryResourceType(storageType);
  const rawPublicId = resourceType === "raw" ? `${publicId}.${rawFileExtension(fileName)}` : publicId;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: rawPublicId,
        resource_type: resourceType,
        type: "authenticated",
        overwrite: false,
        use_filename: false,
        filename_override: fileName,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result) {
          reject(new Error("Cloudinary returned no upload result."));
          return;
        }
        resolve(result);
      },
    );
    stream.once("error", reject);
    Readable.from([buffer]).pipe(stream);
  });
}

export async function createUploadIntent(
  user: RequestUser,
  input: CreateUploadIntentInput,
) {
  if (!isStaff(user) && !user.roles.includes("CUSTOMER")) throw new AppError(403,"UPLOAD_FORBIDDEN","Support role required.");
  assertStorageConfigured();
  const member = { id: user.memberId };
  const expiresAt = new Date(Date.now() + UPLOAD_TTL_MS);
  const id = randomUUID();
  const resourceType = resourceTypeFor(input.contentType);
  const publicId = `resolvedesk/staging/${input.workspaceId}/${id}${
    resourceType === AttachmentStorageType.RAW ? `.${rawFileExtension(input.fileName)}` : ""
  }`;

  const attachment = await prisma.attachment.create({
    data: {
      id,
      workspaceId: input.workspaceId,
      uploaderMemberId: member.id,
      fileName: input.fileName,
      contentType: input.contentType,
      byteSize: input.bytes,
      storagePublicId: publicId,
      storageResourceType: resourceType,
      expiresAt,
    },
    select: { id: true },
  });
  const expiry = expiresAt.getTime();
  const token = signatureFor(attachment.id, expiry);

  return {
    uploadId: attachment.id,
    uploadUrl: `/api/v1/workspaces/${input.workspaceId}/uploads/${attachment.id}/content?expiresAt=${expiry}&token=${token}`,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function uploadFileDirectly(
  user: RequestUser,
  input: CreateUploadIntentInput,
  body: Buffer,
) {
  const intent = await createUploadIntent(user, input);
  const expiresAt = Date.parse(intent.expiresAt);
  await uploadContent({
    actor:user,
    uploadId: intent.uploadId,
    expiresAt: String(expiresAt),
    token: signatureFor(intent.uploadId, expiresAt),
    contentType: input.contentType,
    body,
  });
  return { uploadId: intent.uploadId, expiresAt: intent.expiresAt };
}

export async function uploadContent(input: UploadContentInput): Promise<void> {
  const expiresAt = typeof input.expiresAt === "string" ? Number(input.expiresAt) : NaN;
  if (!Number.isSafeInteger(expiresAt) || Date.now() >= expiresAt || !verifySignature(input.uploadId, expiresAt, input.token)) {
    throw new AppError(401, "UPLOAD_URL_INVALID", "The upload URL is invalid or expired.");
  }

  const attachment = await prisma.attachment.findUnique({ where: { id: input.uploadId, workspaceId:input.actor.workspaceId, uploaderMemberId:input.actor.memberId } });
  if (!attachment || attachment.messageId || attachment.uploadedAt || attachment.expiresAt.getTime() !== expiresAt) {
    throw new AppError(409, "UPLOAD_NOT_AVAILABLE", "This upload can no longer be used.");
  }
  if (Date.now() >= attachment.expiresAt.getTime()) {
    throw new AppError(410, "UPLOAD_EXPIRED", "The upload has expired.");
  }

  if (
    typeof input.contentType !== "string" ||
    normalizeMime(input.contentType, attachment.fileName) !== attachment.contentType
  ) {
    throw new AppError(400, "UPLOAD_TYPE_MISMATCH", "The uploaded file type does not match the upload intent.");
  }
  if (!Buffer.isBuffer(input.body) || input.body.length !== attachment.byteSize || input.body.length > MAX_ATTACHMENT_BYTES) {
    throw new AppError(400, "UPLOAD_SIZE_MISMATCH", "The uploaded file size does not match the upload intent.");
  }

  if (!hasExpectedSignature(input.body, attachment.contentType)) {
    throw new AppError(400, "INVALID_FILE_CONTENT", "The file content does not match the declared type.");
  }

  assertStorageConfigured();
  const now = new Date();
  const claimed = await prisma.attachment.updateMany({
    where: {
      id: attachment.id,
      messageId: null,
      uploadedAt: null,
      uploadStartedAt: null,
      expiresAt: { gt: now },
    },
    data: { uploadStartedAt: now },
  });
  if (claimed.count !== 1) {
    throw new AppError(409, "UPLOAD_IN_PROGRESS", "This upload is already in progress or complete.");
  }

  let stage = "cloudinary_upload";
  try {
    const uploaded = await uploadToCloudinary(
      input.body,
      attachment.storagePublicId.replace(/\.[a-zA-Z0-9]{1,16}$/, ""),
      attachment.contentType,
      attachment.fileName,
    );
    if (
      uploaded.bytes !== attachment.byteSize ||
      uploaded.resource_type !== cloudinaryResourceType(attachment.storageResourceType)
    ) {
      stage = "metadata_cleanup";
      await cloudinary.uploader.destroy(attachment.storagePublicId, {
        resource_type: cloudinaryResourceType(attachment.storageResourceType),
        type: "authenticated",
        invalidate: true,
      });
      throw new AppError(502, "FILE_STORAGE_MISMATCH", "File storage rejected the upload metadata.");
    }

    stage = "database_save";
    await prisma.attachment.update({
      where: { id: attachment.id },
      data: { uploadedAt: new Date(), uploadStartedAt: null },
    });
  } catch (error) {
    // Never log provider messages, request bodies, credentials or signed URLs.
    const outer = error as {error?: unknown} | null;
    const e = (outer?.error ?? error) as {message?: unknown; http_code?: unknown; code?: unknown} | null;
    const msg = typeof e?.message === "string" ? e.message : "";
    const http = typeof e?.http_code === "number" ? e.http_code : null;
    const code = typeof e?.code === "string" && /^(P[0-9]{4}|ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|ETIMEDOUT|CERT_HAS_EXPIRED|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT_IN_CHAIN)$/.test(e.code) ? e.code : null;
    const reason = stage === "database_save" ? "DATABASE_SAVE_FAILED"
      : stage === "metadata_cleanup" ? "METADATA_CLEANUP_FAILED"
      : /invalid signature/i.test(msg) ? "INVALID_SIGNATURE"
      : /unknown api key|invalid api.key|must supply api.key/i.test(msg) ? "API_KEY_REJECTED"
      : /cloud.name|invalid cloud|unknown cloud/i.test(msg) ? "CLOUD_NAME_REJECTED"
      : /stale request|timestamp/i.test(msg) ? "CHECK_CLOCK"
      : /quota|credits|plan limit/i.test(msg) ? "PLAN_LIMIT"
      : /timeout|timed out/i.test(msg) ? "TIMEOUT"
      : /file size|too large/i.test(msg) ? "SIZE_REJECTED"
      : /format|file type|pdf/i.test(msg) ? "FORMAT_REJECTED"
      : /disabled|not allowed|not permitted|restricted/i.test(msg) ? "RESTRICTED"
      : http === 401 ? "AUTH_REJECTED" : http === 403 ? "ACCESS_DENIED"
      : http === 429 ? "RATE_LIMIT" : code ?? "UPSTREAM_ERROR";
    console.error("[storage-check]", JSON.stringify({stage, reason, http, code}));
    await prisma.attachment.updateMany({
      where: { id: attachment.id, uploadedAt: null },
      data: { uploadStartedAt: null },
    });
    if (error instanceof AppError) throw error;
    throw new AppError(502, "FILE_STORAGE_FAILED", "The file could not be uploaded to private storage.");
  }
}

export async function attachUploads(
  tx: Prisma.TransactionClient,
  input: { workspaceId: string; memberId: string; messageId: string; uploadIds: string[] },
): Promise<void> {
  if (input.uploadIds.length === 0) return;
  const now = new Date();
  const where = {
    id: { in: input.uploadIds },
    workspaceId: input.workspaceId,
    uploaderMemberId: input.memberId,
    messageId: null,
    uploadedAt: { not: null },
    byteSize: {gt:0,lte:MAX_ATTACHMENT_BYTES},
    contentType:{in:Object.keys(MIME_TO_FORMAT)},
    expiresAt: { gt: now },
  };
  const eligible = await tx.attachment.count({ where });
  if (eligible !== input.uploadIds.length) {
    throw new AppError(409, "ATTACHMENT_UPLOAD_INVALID", "One or more uploads are incomplete, expired, or not owned by you.");
  }

  const attached = await tx.attachment.updateMany({
    where,
    data: { messageId: input.messageId, attachedAt: now },
  });
  if (attached.count !== input.uploadIds.length) {
    throw new AppError(409, "ATTACHMENT_UPLOAD_INVALID", "One or more uploads were already attached.");
  }
}

export async function getAttachmentDownload(user: RequestUser, attachmentId: string) {
  const attachment = await prisma.attachment.findUnique({
    where: { id: attachmentId, workspaceId:user.workspaceId },
    include: {
      message: { include: { ticket: { select: { id: true, workspaceId: true, requesterId: true } } } },
    },
  });
  if (!attachment?.message) {
    throw new AppError(404, "ATTACHMENT_NOT_FOUND", "Attachment not found.");
  }

  const unavailable = new AppError(404,"ATTACHMENT_NOT_FOUND","Attachment not found.");
  if(user.customerView && attachment.message.visibility!=="PUBLIC") throw unavailable;
  if(!user.customerView && !isStaff(user)) throw unavailable;
  const {scope}=await readScope(prisma,user.workspaceId,user.userId,user.customerView?"customer":"staff");
  if(!await prisma.ticket.findFirst({where:{...scope,id:attachment.message.ticketId},select:{id:true}})) throw unavailable;
  if (!attachment.uploadedAt) {
    throw new AppError(404, "ATTACHMENT_NOT_FOUND", "Attachment not found.");
  }

  assertStorageConfigured();
  const expiresAt = new Date(Date.now() + DOWNLOAD_TTL_MS);
  const url = cloudinary.utils.private_download_url(
    attachment.storagePublicId,
    MIME_TO_FORMAT[attachment.contentType as keyof typeof MIME_TO_FORMAT] ?? rawFileExtension(attachment.fileName),
    {
      resource_type: cloudinaryResourceType(attachment.storageResourceType),
      type: "authenticated",
      expires_at: Math.floor(expiresAt.getTime() / 1000),
    },
  );
  return { url, expiresAt: expiresAt.toISOString() };
}

export async function cleanupExpiredStagingAttachments(): Promise<number> {
  if(!cloudinary.config().api_secret) return 0;
  const now = new Date();
  const staleUploadCutoff = new Date(now.getTime() - UPLOAD_TTL_MS);
  const expired = await prisma.attachment.findMany({
    where: {
      messageId: null,
      expiresAt: { lte: now },
      OR: [{ uploadStartedAt: null }, { uploadStartedAt: { lte: staleUploadCutoff } }],
    },
    take: MAX_CLEANUP_BATCH,
    orderBy: { expiresAt: "asc" },
  });

  for (const attachment of expired) {
    if (attachment.storagePublicId) {
      await cloudinary.uploader.destroy(attachment.storagePublicId, {
        resource_type: cloudinaryResourceType(attachment.storageResourceType),
        type: "authenticated",
        invalidate: true,
      });
    }
    await prisma.attachment.deleteMany({
      where: { id: attachment.id, messageId: null, expiresAt: { lte: now } },
    });
  }
  return expired.length;
}
