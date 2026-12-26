/** A file attached to a ticket or a message. */
export type Attachment = {
  id: string;
  name: string;
  size: number;
  type: string;
};

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** The kinds of file a customer or agent may attach. The backend must enforce the same list. */
export const ALLOWED_EXTENSIONS = ["png", "jpg", "jpeg", "pdf"] as const;

export type CustomerAttachment = {
  id: string;
  fileName: string;
  contentType: string;
  byteSize: number;
  createdAt: string;
  ticket: { id: string; ref: string; subject: string };
  download: { url: string; expiresAt: string } | null;
};