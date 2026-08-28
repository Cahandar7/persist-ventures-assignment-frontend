/* Signed S3 preview URLs are rendered directly and expire automatically. */
/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, type DragEvent } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { formatSize, getFileType, type StoredFile, type StoredFolder } from "@/lib/files";
import { useToast } from "@/components/toast";
import { Icon } from "@/components/icon";
import { usePreferences } from "@/components/preferences";

type FileListProps = {
  files: StoredFile[];
  folders: StoredFolder[];
  trash: boolean;
  onChange: (file: StoredFile) => void;
  onRemove: (id: string) => void;
};

export function FileList({ files, folders, trash, onChange, onRemove }: FileListProps) {
  const { showToast } = useToast();
  const { locale, t } = usePreferences();
  const [pendingAction, setPendingAction] = useState<StoredFile | null>(null);
  const [movingFile, setMovingFile] = useState<StoredFile | null>(null);
  const [moveTarget, setMoveTarget] = useState<string>("");
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [bulkMoveTarget, setBulkMoveTarget] = useState("");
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
      showToast(data.file.isPublic ? "Public link created." : "File is private again.", "success");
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

  async function moveToFolder() {
    if (!movingFile) return;
    setBusyId(movingFile.id);
    try {
      const { data } = await api.patch(`/files/${movingFile.id}/folder`, { folderId: moveTarget || null });
      onChange(data.file);
      setMovingFile(null);
      showToast(moveTarget ? "File moved to folder." : "File moved to All files.", "success");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusyId(""); }
  }

  async function moveSelectedToFolder() {
    if (!selectedFiles.length) return;
    setBulkBusy(true);
    try {
      const { data } = await api.patch("/files/folder-batch", {
        ids: selectedFiles.map((file) => file.id),
        folderId: bulkMoveTarget || null
      });
      (data.files as StoredFile[]).forEach(onChange);
      setSelectedIds(new Set());
      setBulkMoveOpen(false);
      showToast(`${selectedFiles.length} ${selectedFiles.length === 1 ? "file was" : "files were"} moved.`, "success");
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
      {selectedFiles.length > 0 && <><span>{selectedFiles.length} {t("selected")}</span><button className="bulk-move-button" onClick={() => { setBulkMoveTarget(""); setBulkMoveOpen(true); }} disabled={bulkBusy}><Icon name="folder" size={15} />{t("moveToFolder")}</button><button className="bulk-trash-button" onClick={moveSelectedToTrash} disabled={bulkBusy}><Icon name="trash" size={15} />{bulkBusy ? t("wait") : t("moveSelected")}</button></>}
    </div>}
    <section className="file-list-shell">
      <div className="file-list-head"><span /><span /><span>{t("name")}</span><span>{t("location")}</span><span>{t("access")}</span><span>{t("modified")}</span><span>{t("actions")}</span></div>
      <div className="file-list">
        {files.map((file) => <article className={`file-row${selectedIds.has(file.id) ? " selected" : ""}${trash ? " trash-row" : ""}`} key={file.id}>
          {!trash && <label className="file-select"><input type="checkbox" checked={selectedIds.has(file.id)} onChange={() => toggleFileSelection(file.id)} aria-label={`${t("selectFile")} ${file.originalName}`} /></label>}
          {trash && <span className="file-select-placeholder" />}
          <FileThumbnail file={file} draggable={!trash} onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("application/x-lumavault-file", file.id); }} />
          <div className="file-name-cell"><strong title={file.originalName}>{file.originalName}</strong><span>{getFileType(file)} · {formatSize(file.size)}</span></div>
          <span className="file-location">{folders.find((folder) => folder.id === file.folderId)?.name ?? t("noFolder")}</span>
          <span className={`status-badge ${file.isPublic ? "public" : "private"}`}><i />{file.isPublic ? t("public") : t("private")}</span>
          <span className="file-date">{new Date(file.updatedAt ?? file.createdAt).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })}</span>
          <div className="file-row-actions">
            {trash ? <>
              <button title={t("restore")} onClick={() => restore(file)} disabled={busyId === file.id}><Icon name="restore" size={16} /><span>{t("restore")}</span></button>
              <button className="danger" title={t("deleteForever")} onClick={() => setPendingAction(file)} disabled={busyId === file.id}><Icon name="trash" size={16} /><span>{t("deleteForever")}</span></button>
            </> : <>
              <button title={t("download")} onClick={() => download(file)} disabled={busyId === file.id}><Icon name="download" size={16} /><span>{t("download")}</span></button>
              <button title={t("moveToFolder")} onClick={() => { setMoveTarget(file.folderId ?? ""); setMovingFile(file); }}><Icon name="folder" size={16} /><span>{t("moveToFolder")}</span></button>
              <button title={file.isPublic ? t("makePrivate") : t("share")} onClick={() => setVisibility(file)} disabled={busyId === file.id}><Icon name={file.isPublic ? "lock" : "globe"} size={16} /><span>{file.isPublic ? t("makePrivate") : t("share")}</span></button>
              {file.isPublic && <><button title={t("copyLink")} onClick={() => copyLink(file)}><Icon name="link" size={16} /><span>{t("copyLink")}</span></button><button title={t("openLink")} onClick={() => openLink(file)}><Icon name="external" size={16} /><span>{t("openLink")}</span></button></>}
              <button className="danger" title={t("moveTrash")} onClick={() => setPendingAction(file)}><Icon name="trash" size={16} /><span>{t("moveTrash")}</span></button>
            </>}
          </div>
        </article>)}
      </div>
    </section>

    {movingFile && <div className="modal-backdrop" role="presentation" onMouseDown={() => setMovingFile(null)}><div className="confirm-modal move-folder-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><span className="modal-icon"><Icon name="folder" size={21} /></span><h3>{t("moveToFolder")}</h3><p><strong>{movingFile.originalName}</strong></p><label className="form-field"><span>{t("folders")}</span><select value={moveTarget} onChange={(event) => setMoveTarget(event.target.value)}><option value="">{t("noFolder")}</option>{folders.map((folder) => <option value={folder.id} key={folder.id}>{folder.name}</option>)}</select></label><div><button className="secondary-button" onClick={() => setMovingFile(null)}>{t("cancel")}</button><button className="primary-button" onClick={moveToFolder} disabled={busyId === movingFile.id}>{t("moveToFolder")}</button></div></div></div>}

    {bulkMoveOpen && <div className="modal-backdrop" role="presentation" onMouseDown={() => setBulkMoveOpen(false)}><div className="confirm-modal move-folder-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><span className="modal-icon"><Icon name="folder" size={21} /></span><h3>{t("moveToFolder")}</h3><p>{selectedFiles.length} {t("selected")}</p><label className="form-field"><span>{t("folders")}</span><select value={bulkMoveTarget} onChange={(event) => setBulkMoveTarget(event.target.value)}><option value="">{t("noFolder")}</option>{folders.map((folder) => <option value={folder.id} key={folder.id}>{folder.name}</option>)}</select></label><div><button className="secondary-button" onClick={() => setBulkMoveOpen(false)}>{t("cancel")}</button><button className="primary-button" onClick={moveSelectedToFolder} disabled={bulkBusy}>{bulkBusy ? t("wait") : t("moveToFolder")}</button></div></div></div>}

    {pendingAction && <div className="modal-backdrop" role="presentation" onMouseDown={() => setPendingAction(null)}><div className="confirm-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><span className="danger-icon"><Icon name="trash" size={21} /></span><h3>{trash ? t("deleteTitle") : t("moveTitle")}</h3><p><strong>{pendingAction.originalName}</strong><br />{trash ? t("deleteText") : t("moveText")}</p><div><button className="secondary-button" onClick={() => setPendingAction(null)}>{t("cancel")}</button><button className="danger-button" onClick={confirmAction} disabled={busyId === pendingAction.id}>{trash ? t("deleteForever") : t("moveTrash")}</button></div></div></div>}
  </>;
}

function FileThumbnail({ file, draggable, onDragStart }: { file: StoredFile; draggable: boolean; onDragStart: (event: DragEvent<HTMLDivElement>) => void }) {
  const type = getFileType(file);
  const props = draggable ? { draggable: true, onDragStart } : {};
  if (file.previewUrl && file.contentType.startsWith("image/")) return <div className="file-thumbnail media" {...props}><img src={file.previewUrl} alt="" loading="lazy" draggable={false} /></div>;
  if (file.previewUrl && file.contentType.startsWith("video/")) return <div className="file-thumbnail media video-thumb" {...props}><video src={file.previewUrl} muted preload="metadata" /><span><Icon name="video" size={13} /></span></div>;
  if (file.contentType.startsWith("audio/")) return <div className="file-thumbnail audio-thumb" {...props}><Icon name="music" size={19} /></div>;
  return <div className="file-thumbnail generic" {...props}><span><Icon name="file" size={20} /></span><strong>{type}</strong></div>;
}
