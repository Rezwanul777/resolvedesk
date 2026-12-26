import { ofetch } from "ofetch";

import { API_BASE_URL, ApiError, request } from "@/lib/api-client";

/**
 * The backend creates one short-lived upload intent per file, then accepts the
 * exact bytes at its signed URL. It verifies the file type, size and signature.
 */
export async function uploadFiles(workspaceId: string, files: File[] | undefined): Promise<string[]> {
  if (!files?.length) return [];
  return Promise.all(files.map(async (file) => {
    const extension = file.name.split(".").pop()?.toLowerCase();
    const contentType =
      extension === "pdf" ? "application/pdf" :
      extension === "png" ? "image/png" :
      extension === "jpg" || extension === "jpeg" ? "image/jpeg" :
      null;
    if (!contentType || file.type !== contentType) {
      throw new ApiError(`${file.name}: only PNG, JPEG, and PDF files are supported.`);
    }

    const intent = await request<{ uploadId: string; uploadUrl: string }>("/uploads", {
      method: "POST",
      body: { workspaceId, fileName: file.name, contentType, bytes: file.size },
    });
    const baseUrl = API_BASE_URL.startsWith("http") ? API_BASE_URL : window.location.origin;
    const uploadUrl = new URL(intent.uploadUrl, baseUrl).toString();
    await ofetch(uploadUrl, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": contentType },
      body: file,
    });
    return intent.uploadId;
  }));
}