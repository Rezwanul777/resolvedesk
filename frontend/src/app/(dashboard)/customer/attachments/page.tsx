"use client";

import Image from "next/image";
import { useState } from "react";
import { Download, FileText, Image as ImageIcon, Search } from "lucide-react";

import CustomerFeatureShell from "@/components/customers/features/CustomerFeatureShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCustomerAttachments } from "@/hooks/use-tickets";
import { formatSize } from "@/lib/attachment";
import type { Workspace } from "@/types/workspace";

const PAGE_SIZE = 24;
type FileFilter = "all" | "image" | "pdf";

function AttachmentGallery({ workspace }: { workspace: Workspace }) {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<FileFilter>("all");
  const [search, setSearch] = useState("");
  const attachments = useCustomerAttachments(workspace.id, {
    page,
    limit: PAGE_SIZE,
    search: search.trim() || undefined,
    type: filter === "all" ? undefined : filter,
  });
  const files = attachments.data?.data ?? [];

  return (
    <div className="space-y-5">
      <Card className="border-slate-200">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-500">            Matching attachments</p>
            <p className="text-2xl font-bold text-slate-950">
              {attachments.isSuccess ? attachments.data.meta.total.toLocaleString() : "—"}
            </p>
          </div>
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-3 size-4 text-slate-400" aria-hidden="true" />
            <Input
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
              placeholder="Search files or tickets..."
              aria-label="Search attachments"
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2" aria-label="Filter attachments">
        {([
          ["all", "All files"],
          ["image", "Images"],
          ["pdf", "PDFs"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => {
              setPage(1);
              setFilter(value);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filter === value ? "bg-blue-950 text-white" : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {attachments.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading attachments">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-56 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      ) : attachments.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Could not load attachments. {attachments.error.message}{" "}
          <button type="button" className="font-semibold underline" onClick={() => attachments.refetch()}>
            Retry
          </button>
        </p>
      ) : files.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-600">
            {attachments.data.meta.total === 0 && !search.trim() && filter === "all"
              ? "No files have been shared in your tickets yet."
              : "No files match your search or filter."}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {files.map((file) => {
              const isImage = file.contentType.startsWith("image/");
              return (
                <Card key={file.id} className="overflow-hidden border-slate-200">
                  {isImage && file.download ? (
                    <a href={file.download.url} target="_blank" rel="noreferrer" aria-label={`Open ${file.fileName}`}>
                      <Image
                        src={file.download.url}
                        alt={file.fileName}
                        width={720}
                        height={360}
                        unoptimized
                        className="h-40 w-full bg-slate-100 object-cover"
                      />
                    </a>
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-slate-50 text-blue-950">
                      {isImage ? <ImageIcon size={36} aria-hidden="true" /> : <FileText size={36} aria-hidden="true" />}
                    </div>
                  )}
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 truncate font-semibold text-slate-950" title={file.fileName}>
                        {file.fileName}
                      </h2>
                      <Badge variant="neutral">{isImage ? "Image" : "PDF"}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatSize(file.byteSize)} · {new Date(file.createdAt).toLocaleDateString()}
                    </p>
                    <p className="truncate text-xs text-blue-900" title={file.ticket.subject}>
                      {file.ticket.ref} · {file.ticket.subject}
                    </p>
                    {file.download ? (
                      <a
                        href={file.download.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                      >
                        <Download size={15} aria-hidden="true" /> Open file
                      </a>
                    ) : (
                      <p className="text-xs text-slate-500">File preview is unavailable in demo mode.</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <nav aria-label="Attachment pages" className="flex items-center justify-between">
            <span className="text-sm text-slate-500">
              Page {attachments.data.meta.page} of {Math.max(1, attachments.data.meta.totalPages)}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={page >= attachments.data.meta.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}

export default function AttachmentGalleryPage() {
  return (
    <CustomerFeatureShell
      title="Attachment Gallery"
      description="Browse images and documents shared in your support tickets."
    >
      {(workspace) => <AttachmentGallery workspace={workspace} />}
    </CustomerFeatureShell>
  );
}
