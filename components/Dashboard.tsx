"use client";

import { useCallback, useEffect, useState } from "react";
import { callApi } from "@/lib/api-client";
import ChatUI from "./ChatUI";
import FileManager, { type FileRecord } from "./FileManager";
import UploadFile from "./UploadFile";

export default function Dashboard() {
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
        <UploadFile onUploaded={refreshFiles} />
        <FileManager files={files} listState={listState} onChanged={refreshFiles} />
      </div>
      <ChatUI />
    </>
  );
}
