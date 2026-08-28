"use client";

import axios from "axios";
import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { formatSize, type StoredFile } from "@/lib/files";
import { useToast } from "@/components/toast";
import { Icon } from "@/components/icon";
import { usePreferences } from "@/components/preferences";

type UploadStatus = "preparing" | "uploading" | "finishing" | "complete" | "cancelled" | "error";
type UploadTask = {
  id: string;
  file: File;
  contentType: string;
  isPublic: boolean;
  folderId: string | null;
  progress: number;
  status: UploadStatus;
  key?: string;
  error?: string;
};

export function UploadForm({ onComplete, availableStorage, folderId = null }: { onComplete: (file: StoredFile) => void; availableStorage: number; folderId?: string | null }) {
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [isPublic, setIsPublic] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const controllers = useRef(new Map<string, AbortController>());
  const cancelled = useRef(new Set<string>());
  const { showToast } = useToast();
  const { t } = usePreferences();

  function updateTask(id: string, update: Partial<UploadTask>) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, ...update } : task));
  }

  function selectFiles(selected: File[]) {
    if (!selected.length) return;
    const candidates = selected.slice(0, 20);
    if (selected.length > 20) showToast("You can upload up to 20 files at once.", "error");

    const valid = candidates.flatMap((file) => {
      const contentType = getContentType(file);
      if (file.size > 100 * 1024 * 1024) {
        showToast(`${file.name} is larger than 100 MB.`, "error");
        return [];
      }
      if (contentType === "application/octet-stream") {
        showToast(`${file.name} is not supported.`, "error");
        return [];
      }
      return [{ id: crypto.randomUUID(), file, contentType, isPublic, folderId, progress: 0, status: "preparing" as const }];
    });

    const total = valid.reduce((sum, task) => sum + task.file.size, 0);
    if (total > availableStorage) {
      showToast("These files do not fit in your available storage.", "error");
      return;
    }
    if (!valid.length) return;

    setTasks((current) => [...valid, ...current].slice(0, 30));
    void uploadBatch(valid);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function uploadBatch(batch: UploadTask[]) {
    try {
      const { data } = await api.post("/files/presign-batch", {
        files: batch.map((task) => ({ name: task.file.name, size: task.file.size, contentType: task.contentType }))
      });
      const uploads = data.uploads as Array<{ key: string; uploadUrl: string }>;
      batch.forEach((task, index) => updateTask(task.id, { key: uploads[index].key }));

      let nextIndex = 0;
      let completed = 0;
      const completedIds = new Set<string>();
      const runners = Array.from({ length: Math.min(3, batch.length) }, async () => {
        while (nextIndex < batch.length) {
          const index = nextIndex++;
          if (await uploadOne(batch[index], uploads[index])) { completed++; completedIds.add(batch[index].id); }
        }
      });
      await Promise.all(runners);
      setTasks((current) => current.filter((task) => !completedIds.has(task.id)));
      if (completed) showToast(`${completed} ${completed === 1 ? "file" : "files"} uploaded successfully.`, "success");
    } catch (error) {
      const message = getErrorMessage(error);
      batch.forEach((task) => {
        if (!cancelled.current.has(task.id)) updateTask(task.id, { status: "error", error: message });
      });
      showToast(message, "error");
    }
  }

  async function uploadOne(task: UploadTask, signed: { key: string; uploadUrl: string }) {
    if (cancelled.current.has(task.id)) {
      void api.post("/files/cancel-upload", { key: signed.key }).catch(() => undefined);
      return false;
    }

    const controller = new AbortController();
    controllers.current.set(task.id, controller);
    try {
      updateTask(task.id, { status: "uploading", key: signed.key });
      await axios.put(signed.uploadUrl, task.file, {
        headers: { "Content-Type": task.contentType },
        signal: controller.signal,
        onUploadProgress: (event) => updateTask(task.id, { progress: event.total ? Math.round((event.loaded / event.total) * 100) : 0 })
      });
      if (cancelled.current.has(task.id)) throw new axios.CanceledError();

      updateTask(task.id, { status: "finishing", progress: 100 });
      const { data } = await api.post("/files/complete", {
        name: task.file.name,
        size: task.file.size,
        contentType: task.contentType,
        key: signed.key,
        isPublic: task.isPublic,
        folderId: task.folderId
      }, { signal: controller.signal });
      onComplete(data.file);
      updateTask(task.id, { status: "complete", progress: 100 });
      return true;
    } catch (error) {
      if (axios.isCancel(error) || cancelled.current.has(task.id)) {
        updateTask(task.id, { status: "cancelled", error: t("uploadCancelled") });
      } else {
        const message = getS3UploadError(error);
        updateTask(task.id, { status: "error", error: message });
        showToast(`${task.file.name}: ${message}`, "error");
      }
      void api.post("/files/cancel-upload", { key: signed.key }).catch(() => undefined);
      return false;
    } finally {
      controllers.current.delete(task.id);
    }
  }

  function stopUpload(task: UploadTask) {
    cancelled.current.add(task.id);
    controllers.current.get(task.id)?.abort();
    updateTask(task.id, { status: "cancelled", error: t("uploadCancelled") });
    if (task.key) void api.post("/files/cancel-upload", { key: task.key }).catch(() => undefined);
  }

  const pickFiles = (event: ChangeEvent<HTMLInputElement>) => selectFiles(Array.from(event.target.files ?? []));
  function dropFiles(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    selectFiles(Array.from(event.dataTransfer.files));
  }

  return <section className="upload-panel">
    <div className="panel-heading upload-heading"><div><h2>{t("uploadTitle")}</h2><p>{t("uploadDesc")}</p></div><span>{t("maximum")}</span></div>
    <div className="upload-privacy-row">
      <button type="button" className={!isPublic ? "active" : ""} onClick={() => setIsPublic(false)}><Icon name="lock" size={15} /><span><strong>{t("privateFile")}</strong><small>{t("privateHint")}</small></span></button>
      <button type="button" className={isPublic ? "active" : ""} onClick={() => setIsPublic(true)}><Icon name="globe" size={15} /><span><strong>{t("publicLink")}</strong><small>{t("publicHint")}</small></span></button>
    </div>
    <label className={`drop-zone${dragging ? " dragging" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={dropFiles}>
      <input ref={inputRef} type="file" multiple onChange={pickFiles} accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.webm,.mp3,.wav,.ogg,.m4a,.flac,.txt,.zip,.docx" />
      <span className="drop-icon"><Icon name="upload" size={23} /></span>
      <strong>{dragging ? t("drop") : t("drop")}</strong>
      <p>{t("or")} <span>{t("browse")}</span></p>
      <small>{t("formats")}</small>
    </label>

    {tasks.length > 0 && <div className="upload-queue">
      {tasks.map((task) => <div className={`upload-task ${task.status}`} key={task.id}>
        <span className="task-icon"><Icon name={task.contentType.startsWith("audio/") ? "music" : task.contentType.startsWith("image/") ? "image" : task.contentType.startsWith("video/") ? "video" : "file"} size={17} /></span>
        <div className="task-copy"><div><strong>{task.file.name}</strong><span>{formatSize(task.file.size)}</span></div><div className="task-progress"><i style={{ width: `${task.progress}%` }} /></div><small>{task.error ?? statusLabel(task.status, task.progress, t)}</small></div>
        {(task.status === "preparing" || task.status === "uploading" || task.status === "finishing") ? <button type="button" className="stop-upload" onClick={() => stopUpload(task)}><Icon name="close" size={14} />{t("cancel")}</button> : <button type="button" className="dismiss-task" aria-label={t("dismiss")} onClick={() => setTasks((current) => current.filter((item) => item.id !== task.id))}><Icon name="close" size={14} /></button>}
      </div>)}
    </div>}
  </section>;
}

function statusLabel(status: UploadStatus, progress: number, t: ReturnType<typeof usePreferences>["t"]) {
  if (status === "preparing") return t("preparing");
  if (status === "uploading") return `${t("uploading")} ${progress}%`;
  if (status === "finishing") return t("finishing");
  if (status === "complete") return t("uploadComplete");
  if (status === "cancelled") return t("uploadCancelled");
  return t("uploadFailed");
}

function getS3UploadError(error: unknown) {
  if (!axios.isAxiosError(error)) return "The file could not be uploaded.";
  if (!error.response) return "Upload connection was blocked. Check the AWS S3 CORS settings for this site URL.";
  if (error.response.status === 403) return "Cloud storage denied this upload.";
  return getErrorMessage(error);
}

function getContentType(file: File) {
  if (file.type) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase();
  const types: Record<string, string> = {
    pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
    mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", m4a: "audio/mp4", flac: "audio/flac",
    txt: "text/plain", zip: "application/zip", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  };
  return types[extension ?? ""] ?? "application/octet-stream";
}
