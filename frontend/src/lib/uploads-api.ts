import { request } from "@/lib/api-client";
import type { Attachment } from "@/types/attachment";

/**
 * Upload files before sending a message (real backend only; demo mode skips this).
 * ASSUMED: POST /uploads, multipart field "files", returns [{ id, name, size, type }].
 * The ticket or message request then carries `attachmentIds`. The backend must check size,
 * type and the owner again: the checks in the browser are only for a friendly error.
 */
export async function uploadFiles(workspaceId: string, files: File[] | undefined): Promise<string[]> {
  if (!files?.length) return [];
  const form = new FormData();
  form.append("workspaceId", workspaceId);
  for (const file of files) form.append("files", file);
  const saved = await request<Attachment[]>("/uploads", { method: "POST", body: form });
  return saved.map((a) => a.id);
}