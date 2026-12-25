"use client";

import { useState } from "react";
import { callApi, errorMessage } from "@/lib/api-client";
import { fileExtension } from "@/lib/file-types";

// The shape of our data, based on our Supabase table
export type FileRecord = {
  id: string;
  file_name: string;
  file_size: number;
  created_at: string;
};

type Props = {
  readOnly: boolean;
  files: FileRecord[];
  listState: "loading" | "ready" | "failed";
  onChanged: () => Promise<void>;
};

const SMALL_BUTTON =
  "rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60";

export default function FileManager({ readOnly, files, listState, onChanged }: Props) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleDelete = async (id: string) => {
    setIsDeleting(true);
    setDeleteError("");
    try {
      await callApi(`/api/files/${encodeURIComponent(id)}`, { method: "DELETE" });
      await onChanged();
    } catch (error) {
      setDeleteError(errorMessage(error));
    } finally {
      setIsDeleting(false);
      setConfirmingId(null);
    }
  };

  // Quick utility to convert raw bytes into readable KB/MB
  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <section className="glass-panel rounded-xl p-6">
      <h2 className="mb-2 text-lg font-semibold">2. Knowledge Base</h2>
      <p className="mb-4 text-sm text-slate-400">Documents currently stored in the vector database.</p>

      {listState === "failed" && (
        <div role="alert" className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
          <span>Your files could not be loaded.</span>
          <button type="button" onClick={onChanged} className={`${SMALL_BUTTON} bg-red-500/15 hover:bg-red-500/25`}>
            Try again
          </button>
        </div>
      )}
      {deleteError && (
        <p role="alert" className="mb-3 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{deleteError}</p>
      )}

      {listState === "loading" && <p className="animate-shimmer rounded-lg p-3 text-sm text-slate-400">Loading files...</p>}
      {listState === "ready" && files.length === 0 && (
        <p className="text-sm text-slate-400">No files uploaded yet.</p>
      )}
      {files.length > 0 && (
        <ul className="max-h-60 divide-y divide-indigo-500/10 overflow-y-auto pr-2">
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-3 py-3">
              <span className="w-11 shrink-0 rounded bg-indigo-500/15 py-1 text-center font-mono text-[11px] uppercase text-indigo-300">
                {fileExtension(file.file_name) || "file"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" title={file.file_name}>
                  {file.file_name}
                </p>
                <p className="text-xs text-slate-400">
                  {new Date(file.created_at).toLocaleDateString()} • {formatBytes(file.file_size)}
                </p>
              </div>

              {readOnly ? null : confirmingId === file.id ? (
                // Cancel sits where Delete was, so an accidental double-click does no harm
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => handleDelete(file.id)}
                    disabled={isDeleting}
                    className={`${SMALL_BUTTON} bg-red-600 text-white hover:bg-red-500`}
                  >
                    {isDeleting ? "Deleting..." : "Yes, delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingId(null)}
                    disabled={isDeleting}
                    className={`${SMALL_BUTTON} text-slate-300 hover:bg-slate-700/50`}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingId(file.id)}
                  disabled={isDeleting}
                  aria-label={`Delete ${file.file_name}`}
                  className={`${SMALL_BUTTON} shrink-0 text-slate-400 hover:bg-red-500/15 hover:text-red-300`}
                >
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
