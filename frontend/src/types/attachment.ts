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
export const ALLOWED_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp", "pdf", "txt", "csv", "docx", "xlsx"] as const;