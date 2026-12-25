"use client";

import { useRef, useState } from "react";
import { callApi, errorMessage } from "@/lib/api-client";
import { ACCEPTED_FILES, findFileProblem } from "@/lib/file-types";

type Status = { tone: "info" | "success" | "error"; text: string };

const TONE_CLASSES: Record<Status["tone"], string> = {
  info: "bg-indigo-500/10 text-indigo-200",
  success: "bg-emerald-500/10 text-emerald-300",
  error: "bg-red-500/10 text-red-300",
};

export default function UploadFile({ onUploaded }: { onUploaded: () => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    const problem = selected && findFileProblem(selected);

    setFile(problem ? null : selected);
    setStatus(problem ? { tone: "error", text: problem } : null);
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsLoading(true);
    setStatus({ tone: "info", text: "Reading and indexing your file. Long documents can take a few minutes." });

    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await callApi("/api/upload", { method: "POST", body: formData });
      const data = await response.json();

      const summary = `Added ${file.name} (${data.chunks} ${data.chunks === 1 ? "chunk" : "chunks"}).`;
      setStatus({ tone: "success", text: data.warning ? `${summary} ${data.warning}` : summary });
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      onUploaded();
    } catch (error) {
      setStatus({ tone: "error", text: errorMessage(error) });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="glass-panel rounded-xl p-6">
      <h2 className="mb-2 text-lg font-semibold">1. Upload Document</h2>
      <p id="upload-help" className="mb-4 text-sm text-slate-400">
        Add a PDF, an image (PNG, JPG or WebP), or a .txt or .md file. Up to 4 MB.
      </p>

      <div className="flex flex-col gap-4">
        <input
          type="file"
          accept={ACCEPTED_FILES}
          ref={fileInputRef}
          onChange={handleFileChange}
          disabled={isLoading}
          aria-label="Choose a file to upload"
          aria-describedby="upload-help"
          className="block w-full cursor-pointer rounded-lg border border-indigo-500/20 p-2 text-sm text-slate-300 file:mr-4 file:cursor-pointer file:rounded-md file:border-0 file:bg-indigo-500/15 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-200 hover:file:bg-indigo-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || isLoading}
          className={`rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400 ${
            isLoading ? "animate-pulse-glow" : ""
          }`}
        >
          {isLoading ? "Processing..." : "Upload & Vectorize"}
        </button>

        <div role="status">
          {status && (
            <p className={`rounded-lg p-3 text-sm wrap-anywhere ${TONE_CLASSES[status.tone]}`}>{status.text}</p>
          )}
        </div>
      </div>
    </section>
  );
}
