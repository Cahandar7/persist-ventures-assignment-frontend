/* Signed S3 preview URLs are rendered directly and expire automatically. */
/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { formatSize, getFileType, type StoredFile } from "@/lib/files";
import { useToast } from "@/components/toast";
import { Icon } from "@/components/icon";
import { usePreferences } from "@/components/preferences";

export function FileList({ files, trash, onChange, onRemove }: { files: StoredFile[]; trash: boolean; onChange: (file: StoredFile) => void; onRemove: (id: string) => void }) {
  const { showToast } = useToast();
  const { locale, t } = usePreferences();
  const [pendingAction, setPendingAction] = useState<StoredFile | null>(null);
  const [busyId, setBusyId] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const selectedFiles = files.filter((file) => selectedIds.has(file.id));
  const allFilesSelected = files.length > 0 && files.every((file) => selectedIds.has(file.id));

  async function download(file: StoredFile) {
    setBusyId(file.id);
    try {
      const { data } = await api.get(`/files/${file.id}/download`);
      window.location.assign(data.url);
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusyId(""); }
  }

  async function setVisibility(file: StoredFile) {
    setBusyId(file.id);
    try {
      const { data } = await api.patch(`/files/${file.id}`, { isPublic: !file.isPublic });
      onChange(data.file);
      showToast(data.file.isPublic ? "File is now public." : "File is now private.", "success");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusyId(""); }
  }

  async function copyLink(file: StoredFile) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/share/${file.shareId}`);
      showToast("Share link copied.", "success");
    } catch { showToast("Could not copy the share link.", "error"); }
  }

  function openLink(file: StoredFile) {
    window.open(`/share/${file.shareId}`, "_blank", "noopener,noreferrer");
  }

  async function restore(file: StoredFile) {
    setBusyId(file.id);
    try {
      const { data } = await api.post(`/files/${file.id}/restore`);
      onChange(data.file);
      showToast("File restored.", "success");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusyId(""); }
  }

  function toggleFileSelection(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllFiles() {
    setSelectedIds(allFilesSelected ? new Set() : new Set(files.map((file) => file.id)));
  }

  async function moveSelectedToTrash() {
    if (!selectedFiles.length) return;
    setBulkBusy(true);
    try {
      const { data } = await api.post("/files/trash-batch", { ids: selectedFiles.map((file) => file.id) });
      (data.files as StoredFile[]).forEach(onChange);
      setSelectedIds(new Set());
      showToast(`${selectedFiles.length} ${selectedFiles.length === 1 ? "file was" : "files were"} moved to trash.`, "success");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBulkBusy(false); }
  }

  async function confirmAction() {
    if (!pendingAction) return;
    const file = pendingAction;
    setBusyId(file.id);
    try {
      if (trash) {
        await api.delete(`/files/${file.id}/permanent`);
        onRemove(file.id);
        showToast("File permanently deleted.", "success");
      } else {
        const { data } = await api.delete(`/files/${file.id}`);
        onChange(data.file);
        showToast("File moved to trash.", "success");
      }
      setPendingAction(null);
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusyId(""); }
  }

  if (!files.length) return <section className="empty-state"><span><Icon name={trash ? "trash" : "folder"} size={25} /></span><h2>{trash ? t("noTrash") : t("noFiles")}</h2><p>{trash ? t("noTrashHint") : t("noFilesHint")}</p></section>;

  return <>
    {!trash && <div className="bulk-actions">
      <button className="bulk-select-all" onClick={toggleAllFiles}>{allFilesSelected ? t("clearSelection") : t("selectAll")}</button>
      {selectedFiles.length > 0 && <><span>{selectedFiles.length} {t("selected")}</span><button className="bulk-trash-button" onClick={moveSelectedToTrash} disabled={bulkBusy}><Icon name="trash" size={15} />{bulkBusy ? t("wait") : t("moveSelected")}</button></>}
    </div>}
    <section className="file-grid">
      {files.map((file) => <article className={`file-card${selectedIds.has(file.id) ? " selected" : ""}`} key={file.id}>
        {!trash && <label className="file-select"><input type="checkbox" checked={selectedIds.has(file.id)} onChange={() => toggleFileSelection(file.id)} aria-label={`${t("selectFile")} ${file.originalName}`} /></label>}
        <FileThumbnail file={file} />
        <div className="file-card-body">
          <div className="file-card-title"><div><strong title={file.originalName}>{file.originalName}</strong><span>{formatSize(file.size)} · {new Date(file.createdAt).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })}</span></div><span className={`status-badge ${file.isPublic ? "public" : "private"}`}><i />{file.isPublic ? t("public") : t("private")}</span></div>
          <div className="file-card-actions">
            {trash ? <>
              <button onClick={() => restore(file)} disabled={busyId === file.id}><Icon name="restore" size={15} />{t("restore")}</button>
              <button className="danger" onClick={() => setPendingAction(file)} disabled={busyId === file.id}><Icon name="trash" size={15} />{t("deleteForever")}</button>
            </> : <>
              <button onClick={() => download(file)} disabled={busyId === file.id}><Icon name="download" size={15} />{t("download")}</button>
              <button onClick={() => setVisibility(file)} disabled={busyId === file.id}><Icon name={file.isPublic ? "lock" : "globe"} size={15} />{file.isPublic ? t("makePrivate") : t("share")}</button>
              {file.isPublic && <>
                <button onClick={() => copyLink(file)}><Icon name="link" size={15} />{t("copyLink")}</button>
                <button onClick={() => openLink(file)}><Icon name="external" size={15} />{t("openLink")}</button>
              </>}
              <button className="danger" onClick={() => setPendingAction(file)}><Icon name="trash" size={15} />{t("moveTrash")}</button>
            </>}
          </div>
        </div>
      </article>)}
    </section>
    {pendingAction && <div className="modal-backdrop" role="presentation" onMouseDown={() => setPendingAction(null)}><div className="confirm-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><span className="danger-icon"><Icon name="trash" size={21} /></span><h3>{trash ? t("deleteTitle") : t("moveTitle")}</h3><p><strong>{pendingAction.originalName}</strong><br />{trash ? t("deleteText") : t("moveText")}</p><div><button className="secondary-button" onClick={() => setPendingAction(null)}>{t("cancel")}</button><button className="danger-button" onClick={confirmAction} disabled={busyId === pendingAction.id}>{trash ? t("deleteForever") : t("moveTrash")}</button></div></div></div>}
  </>;
}

function FileThumbnail({ file }: { file: StoredFile }) {
  const type = getFileType(file);
  if (file.previewUrl && file.contentType.startsWith("image/")) return <div className="file-thumbnail media"><img src={file.previewUrl} alt="" loading="lazy" /></div>;
  if (file.previewUrl && file.contentType.startsWith("video/")) return <div className="file-thumbnail media video-thumb"><video src={file.previewUrl} muted preload="metadata" /><span><Icon name="video" size={18} /></span></div>;
  if (file.previewUrl && file.contentType.startsWith("audio/")) return <div className="file-thumbnail audio-thumb"><span><Icon name="music" size={22} /></span><audio src={file.previewUrl} controls preload="metadata" /></div>;
  return <div className="file-thumbnail generic"><span><Icon name="file" size={28} /></span><strong>{type}</strong></div>;
}
