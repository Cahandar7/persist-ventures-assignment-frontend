"use client";

import axios from "axios";
import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { formatSize, type StoredFile } from "@/lib/files";
import { useToast } from "@/components/toast";
import { Icon } from "@/components/icon";

export function UploadForm({ onComplete }: { onComplete: (file: StoredFile) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [isPublic, setIsPublic] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  async function upload() {
    if (!file) return;
    setProgress(0);
    let stage: "preparing" | "uploading" | "finishing" = "preparing";
    try {
      const metadata = { name: file.name, size: file.size, contentType: getContentType(file) };
      const { data: signed } = await api.post("/files/presign", metadata);
      stage = "uploading";
      await axios.put(signed.uploadUrl, file, {
        headers: { "Content-Type": metadata.contentType },
        onUploadProgress: (event) => setProgress(event.total ? Math.round((event.loaded / event.total) * 100) : 0)
      });
      stage = "finishing";
      const { data } = await api.post("/files/complete", { ...metadata, key: signed.key, isPublic });
      onComplete(data.file);
      showToast("File uploaded successfully.", "success");
      setFile(null);
      setIsPublic(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      setProgress(null);
      const message = stage === "uploading"
        ? getS3UploadError(err)
        : getErrorMessage(err);
      showToast(message, "error");
    }
  }

  function selectFile(nextFile?: File) {
    if (!nextFile) return;
    if (nextFile.size > 100 * 1024 * 1024) {
      showToast("The file is larger than the 100 MB limit.", "error");
      return;
    }
    if (getContentType(nextFile) === "application/octet-stream") {
      showToast("This file type is not supported.", "error");
      return;
    }
    setFile(nextFile);
  }

  const pickFile = (event: ChangeEvent<HTMLInputElement>) => selectFile(event.target.files?.[0]);

  function dropFile(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    selectFile(event.dataTransfer.files[0]);
  }

  return <section className="upload-panel">
    <div className="panel-heading"><div><h2>Upload a file</h2><p>Add a file to your private workspace.</p></div><span>Maximum 100 MB</span></div>
    <label className={`drop-zone${dragging ? " dragging" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={dropFile}>
      <input ref={inputRef} type="file" onChange={pickFile} accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.webm,.txt,.zip,.docx" disabled={progress !== null} />
      <span className="drop-icon"><Icon name="upload" size={23} /></span>
      <strong>{dragging ? "Drop your file here" : "Drag and drop a file here"}</strong>
      <p>or <span>browse your computer</span></p>
      <small>PDF, JPG, PNG, WEBP, MP4, WEBM, TXT, ZIP and DOCX</small>
    </label>

    {file && <div className="selected-file"><span className="selected-file-icon"><Icon name="file" size={20} /></span><div><strong>{file.name}</strong><span>{formatSize(file.size)}</span></div><button type="button" disabled={progress !== null} onClick={() => { setFile(null); if (inputRef.current) inputRef.current.value = ""; }} aria-label="Remove selected file"><Icon name="close" size={17} /></button></div>}

    <div className="upload-footer">
      <label className="visibility-control"><input type="checkbox" checked={isPublic} disabled={progress !== null} onChange={(event) => setIsPublic(event.target.checked)} /><span className="switch"><i /></span><span><strong>{isPublic ? "Public link" : "Private file"}</strong><small>{isPublic ? "Anyone with the link can download" : "Only you can access this file"}</small></span></label>
      <button className="primary-button upload-button" onClick={upload} disabled={!file || progress !== null}>{progress !== null ? `Uploading ${progress}%` : <><Icon name="upload" size={17} /> Upload file</>}</button>
    </div>

    {progress !== null && <div className="upload-progress"><div><span>Uploading {file?.name}</span><strong>{progress}%</strong></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div></div>}
  </section>;
}

function getS3UploadError(error: unknown) {
  if (!axios.isAxiosError(error)) return "The file could not be uploaded to storage.";
  if (!error.response) return "S3 blocked this website. Add your Vercel URL to the bucket CORS settings.";
  if (error.response.status === 403) return "S3 denied this upload. Check the Render AWS credentials and s3:PutObject permission.";
  return "S3 could not upload this file. Please try again.";
}

function getContentType(file: File) {
  if (file.type) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase();
  const types: Record<string, string> = {
    pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
    webp: "image/webp", txt: "text/plain", zip: "application/zip",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  };
  return types[extension ?? ""] ?? "application/octet-stream";
}
