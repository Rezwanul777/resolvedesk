import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Readable } from "node:stream";
import type { UploadApiResponse } from "cloudinary";
import { AttachmentStorageType } from "../../../generated/prisma/enums.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { cloudinary } from "../../lib/cloudinary.js";
import { prisma } from "../../lib/prisma.js";
import type { RequestUser } from "../../middleware/checkAuth.js";
import { AppError } from "../../utils/app-error.js";
import { resolveWorkspaceMember, STAFF_ROLES } from "../shared/workspace-access.js";
import { MAX_ATTACHMENT_BYTES, type CreateUploadIntentInput } from "./attachment.validation.js";
import config from "../../config/index.js";

const UPLOAD_TTL_MS = 15 * 60 * 1000;
const DOWNLOAD_TTL_MS = 5 * 60 * 1000;
const MAX_CLEANUP_BATCH = 100;
const MIME_TO_FORMAT = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
} as const;

type UploadContentInput = {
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
  return contentType === "image/png" || contentType === "image/jpeg"
    ? AttachmentStorageType.IMAGE
    : AttachmentStorageType.RAW;
}

function cloudinaryResourceType(resourceType: AttachmentStorageType): "raw" | "image" {
  return resourceType === AttachmentStorageType.RAW ? "raw" : "image";
}

function hasExpectedSignature(buffer: Buffer, contentType: string): boolean {
  if (contentType === "application/pdf") return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  if (contentType === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (contentType === "image/jpeg") return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  return true;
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
    Readable.from([buffer]).pipe(stream);
  });
}

export async function createUploadIntent(
  user: RequestUser,
  input: CreateUploadIntentInput,
) {
  assertStorageConfigured();
  const member = await resolveWorkspaceMember(input.workspaceId, user.userId);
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
    uploadUrl: `/api/v1/uploads/${attachment.id}/content?expiresAt=${expiry}&token=${token}`,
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

  const attachment = await prisma.attachment.findUnique({ where: { id: input.uploadId } });
  if (!attachment || attachment.messageId || attachment.uploadedAt || attachment.expiresAt.getTime() !== expiresAt) {
    throw new AppError(409, "UPLOAD_NOT_AVAILABLE", "This upload can no longer be used.");
  }
  if (Date.now() >= attachment.expiresAt.getTime()) {
    throw new AppError(410, "UPLOAD_EXPIRED", "The upload has expired.");
  }

  if (
    typeof input.contentType !== "string" ||
    input.contentType.split(";")[0]?.trim().toLowerCase() !== attachment.contentType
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
      await cloudinary.uploader.destroy(attachment.storagePublicId, {
        resource_type: cloudinaryResourceType(attachment.storageResourceType),
        type: "authenticated",
        invalidate: true,
      });
      throw new AppError(502, "FILE_STORAGE_MISMATCH", "File storage rejected the upload metadata.");
    }

    await prisma.attachment.update({
      where: { id: attachment.id },
      data: { uploadedAt: new Date(), uploadStartedAt: null },
    });
  } catch (error) {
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
    where: { id: attachmentId },
    include: {
      message: { include: { ticket: { select: { id: true, workspaceId: true, requesterId: true } } } },
    },
  });
  if (!attachment?.message) {
    throw new AppError(404, "ATTACHMENT_NOT_FOUND", "Attachment not found.");
  }

  const member = await resolveWorkspaceMember(attachment.workspaceId, user.userId);
  const isStaff = STAFF_ROLES.some((role) => role === user.role);
  if (!isStaff && (attachment.message.visibility !== "PUBLIC" || attachment.message.ticket.requesterId !== member.id)) {
    throw new AppError(404, "ATTACHMENT_NOT_FOUND", "Attachment not found.");
  }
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
