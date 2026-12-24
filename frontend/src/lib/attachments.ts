import { ALLOWED_EXTENSIONS, MAX_FILES, MAX_FILE_BYTES, type Attachment } from "@/types/attachment";

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const extensionOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

/**
 * Checks the files a person picked against the rules (count, size, type).
 * Returns the files that may stay and a plain sentence for each one that was left out.
 */
export function validateFiles(existing: File[], picked: File[]): { accepted: File[]; errors: string[] } {
  const accepted: File[] = [];
  const errors: string[] = [];
  for (const file of picked) {
    if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(extensionOf(file.name))) {
      errors.push(`${file.name}: this type of file is not allowed. Use ${ALLOWED_EXTENSIONS.join(", ")}.`);
    } else if (file.size > MAX_FILE_BYTES) {
      errors.push(`${file.name}: it is ${formatSize(file.size)}. The limit is ${formatSize(MAX_FILE_BYTES)} per file.`);
    } else if (file.size === 0) {
      errors.push(`${file.name}: the file is empty.`);
    } else if (existing.length + accepted.length >= MAX_FILES) {
      errors.push(`${file.name}: you can attach up to ${MAX_FILES} files.`);
    } else {
      accepted.push(file);
    }
  }
  return { accepted, errors };
}

/** Demo mode only: pretend to upload. Only the name, size and type are kept. */
export function fakeUpload(files: File[] | undefined): Attachment[] {
  return (files ?? []).map((f) => ({ id: crypto.randomUUID(), name: f.name, size: f.size, type: f.type }));
}