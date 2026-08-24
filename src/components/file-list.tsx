"use client";

import { useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { formatSize, type StoredFile } from "@/lib/files";
import { useToast } from "@/components/toast";
import { Icon } from "@/components/icon";

export function FileList({ files, onChange }: { files: StoredFile[]; onChange: (files: StoredFile[]) => void }) {
  const { showToast } = useToast();
  const [pendingDelete, setPendingDelete] = useState<StoredFile | null>(null);
  const [busyId, setBusyId] = useState("");

  async function download(file: StoredFile) {
    setBusyId(file.id);
    try {
      const { data } = await api.get(`/files/${file.id}/download`);
      window.location.assign(data.url);
    } catch (err) { showToast(getErrorMessage(err), "error"); }
    finally { setBusyId(""); }
  }

  async function setVisibility(file: StoredFile) {
    setBusyId(file.id);
    try {
      const { data } = await api.patch(`/files/${file.id}`, { isPublic: !file.isPublic });
      onChange(files.map((item) => item.id === file.id ? data.file : item));
      showToast(data.file.isPublic ? "File is now public." : "File is now private.", "success");
    } catch (err) { showToast(getErrorMessage(err), "error"); }
    finally { setBusyId(""); }
  }

  async function copyLink(file: StoredFile) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/share/${file.shareId}`);
      showToast("Share link copied.", "success");
    } catch { showToast("Could not copy the share link.", "error"); }
  }

  async function remove() {
    if (!pendingDelete) return;
    const file = pendingDelete;
    const previousFiles = files;
    setPendingDelete(null);
    onChange(files.filter((item) => item.id !== file.id));
    setBusyId(file.id);
    try {
      await api.delete(`/files/${file.id}`);
      showToast("File deleted.", "success");
    } catch (err) {
      onChange(previousFiles);
      showToast(getErrorMessage(err), "error");
    }
    finally { setBusyId(""); }
  }

  const type = (file: StoredFile) => file.contentType.startsWith("image/") ? "Image" : file.contentType === "application/pdf" ? "PDF" : file.originalName.split(".").pop()?.toUpperCase() || "File";

  if (!files.length) return <section className="empty-state"><span><Icon name="file" size={25} /></span><h2>No files yet</h2><p>Upload your first file and it will appear here.</p></section>;

  return <section className="files-panel">
    <div className="panel-heading files-heading"><div><h2>All files</h2><p>{files.length} {files.length === 1 ? "file" : "files"} in your workspace</p></div></div>
    <div className="file-list">
    {files.map((file) => <article className="file-row" key={file.id}>
      <span className="file-type-icon"><Icon name="file" size={20} /><small>{type(file)}</small></span>
      <div className="file-info"><strong title={file.originalName}>{file.originalName}</strong><span>{formatSize(file.size)}<i />{new Date(file.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span></div>
      <span className={`status-badge ${file.isPublic ? "public" : "private"}`}><i />{file.isPublic ? "Shared" : "Private"}</span>
      <div className="file-actions">
        <button className="file-action" onClick={() => download(file)} disabled={busyId === file.id} title="Download"><Icon name="download" /><span>Download</span></button>
        <button className="file-action" onClick={() => setVisibility(file)} disabled={busyId === file.id} title={file.isPublic ? "Make private" : "Create public link"}><Icon name={file.isPublic ? "lock" : "globe"} /><span>{file.isPublic ? "Make private" : "Share"}</span></button>
        {file.isPublic && <button className="file-action" onClick={() => copyLink(file)} title="Copy share link"><Icon name="link" /><span>Copy link</span></button>}
        <button className="file-action delete" onClick={() => setPendingDelete(file)} title="Delete"><Icon name="trash" /><span>Delete</span></button>
      </div>
    </article>)}
    </div>
    {pendingDelete && <div className="modal-backdrop" role="presentation" onMouseDown={() => setPendingDelete(null)}><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title" onMouseDown={(event) => event.stopPropagation()}><span className="danger-icon"><Icon name="trash" size={21} /></span><h3 id="delete-title">Delete this file?</h3><p><strong>{pendingDelete.originalName}</strong> will be permanently removed. This cannot be undone.</p><div><button className="secondary-button" onClick={() => setPendingDelete(null)}>Cancel</button><button className="danger-button" onClick={remove} disabled={busyId === pendingDelete.id}>{busyId === pendingDelete.id ? "Deleting…" : "Delete file"}</button></div></div></div>}
  </section>;
}
