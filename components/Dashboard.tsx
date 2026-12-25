"use client";

import { useCallback, useEffect, useState } from "react";
import { callApi } from "@/lib/api-client";
import ChatUI from "./ChatUI";
import FileManager, { type FileRecord } from "./FileManager";
import UploadFile from "./UploadFile";

export default function Dashboard({ isDemo }: { isDemo: boolean }) {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [listState, setListState] = useState<"loading" | "ready" | "failed">("loading");

  // Runs on page load, and again after every upload or delete
  const refreshFiles = useCallback(async () => {
    try {
      const response = await callApi("/api/files");
      const data = await response.json();
      setFiles(data.files);
      setListState("ready");
    } catch (error) {
      console.error("Failed to load files:", error);
      setListState("failed");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the request finishes
    refreshFiles();
  }, [refreshFiles]);

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        {isDemo ? <DemoNotice /> : <UploadFile onUploaded={refreshFiles} />}
        <FileManager readOnly={isDemo} files={files} listState={listState} onChanged={refreshFiles} />
      </div>
      <ChatUI isDemo={isDemo} />
    </>
  );
}

function DemoNotice() {
  return (
    <section className="glass-panel rounded-xl p-6">
      <h2 className="mb-2 text-lg font-semibold">1. Demo Mode</h2>
      <p className="text-sm text-slate-300">
        Ask questions about the sample documents listed here. In the full app you can also upload PDFs, scans, images
        and text files, and delete them.
      </p>
    </section>
  );
}
