"use client";

import { useId, useRef, useState } from "react";
import { FileText, Paperclip, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatSize, validateFiles } from "@/lib/attachments";
import { ALLOWED_EXTENSIONS, MAX_FILES, MAX_FILE_BYTES, type Attachment } from "@/types/attachment";

/** Choose files to send with a message. The browser checks are for a friendly error; the backend checks again. */
export function AttachmentPicker({
  files,
  onChange,
  disabled,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function add(picked: FileList | null) {
    if (!picked) return;
    const { accepted, errors: problems } = validateFiles(files, Array.from(picked));
    setErrors(problems);
    if (accepted.length) onChange([...files, ...accepted]);
    // Allow choosing the same file again after removing it.
    if (input.current) input.current.value = "";
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={input}
          id={inputId}
          type="file"
          multiple
          className="sr-only"
          accept={ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",")}
          disabled={disabled || files.length >= MAX_FILES}
          onChange={(e) => add(e.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || files.length >= MAX_FILES}
          onClick={() => input.current?.click()}
        >
          <Paperclip className="size-4" aria-hidden="true" /> Attach files
        </Button>
        <span className="text-sm text-muted-foreground">
          Up to {MAX_FILES} files, {formatSize(MAX_FILE_BYTES)} each. Images, PDF, text, CSV, Word, Excel.
        </span>
      </div>
      {errors.length > 0 && (
        <ul role="alert" className="list-disc pl-5 text-sm text-destructive">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {files.length > 0 && (
        <ul aria-label="Files to send" className="flex flex-col gap-1.5">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-md border bg-secondary/50 px-3 py-1.5 text-sm">
              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-muted-foreground">{formatSize(f.size)}</span>
              <button
                type="button"
                className="rounded p-1 hover:bg-secondary"
                aria-label={`Remove ${f.name}`}
                onClick={() => onChange(files.filter((_, j) => j !== i))}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Files already sent. In demo mode only the details are kept, so there is no download. */
export function AttachmentList({ items }: { items: Attachment[] }) {
  if (!items.length) return null;
  return (
    <ul aria-label="Attachments" className="mt-2 flex flex-wrap gap-2">
      {items.map((a) => (
        <li key={a.id} className="flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 text-sm">
          <Paperclip className="size-3.5 text-muted-foreground" aria-hidden="true" />
          {a.name}
          <span className="text-muted-foreground">({formatSize(a.size)})</span>
        </li>
      ))}
    </ul>
  );
}