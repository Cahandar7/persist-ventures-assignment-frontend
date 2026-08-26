/* The preview URL is a short-lived S3 URL, so it is rendered directly instead of through Next.js image optimization. */
/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getErrorMessage } from "@/lib/api";
import { formatSize, type StoredFile } from "@/lib/files";
import { Icon } from "@/components/icon";
import { useToast } from "@/components/toast";
import { Brand } from "@/components/brand";
import { PreferenceControls, usePreferences } from "@/components/preferences";

type StructuredPreview =
  | { kind: "text" | "document"; content: string }
  | { kind: "archive"; entries: string[] };

type PreviewStatus = "idle" | "loading" | "ready" | "unavailable";

export default function SharePage({ params }: { params: Promise<{ shareId: string }> }) {
  const [file, setFile] = useState<StoredFile | null>(null);
  const [shareId, setShareId] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [structuredPreview, setStructuredPreview] = useState<StructuredPreview | null>(null);
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>("idle");
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const { showToast } = useToast();
  const { t } = usePreferences();

  useEffect(() => {
    params.then(({ shareId: id }) => {
      setShareId(id);
      api.get(`/public/${id}`)
        .then(({ data }) => {
          const sharedFile = data.file as StoredFile;
          setFile(sharedFile);
          setPreviewStatus("loading");

          if (usesDirectPreview(sharedFile.contentType)) {
            api.get(`/public/${id}/preview`)
              .then(({ data: preview }) => {
                setPreviewUrl(preview.url);
                setPreviewStatus("ready");
              })
              .catch(() => setPreviewStatus("unavailable"));
            return;
          }

          void loadStructuredPreview(id, sharedFile)
            .then((preview) => {
              setStructuredPreview(preview);
              setPreviewStatus("ready");
            })
            .catch(() => setPreviewStatus("unavailable"));
        })
        .catch(() => setError("This file is unavailable."));
    });
  }, [params]);

  async function download() {
    setDownloading(true);
    try {
      const { data } = await api.get(`/public/${shareId}/download`);
      window.location.assign(data.url);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setDownloading(false);
    }
  }

  return <main className="share-page">
    <div className="share-topbar"><Brand /><PreferenceControls compact /></div>
    <section className="share-card">
      {error ? <UnavailableFile error={error} /> : !file ? <LoadingFile /> : <>
        <span className="shared-file-icon"><Icon name="file" size={28} /></span>
        <span className="share-label">{t("sharedFile")}</span>
        <h1>{file.originalName}</h1>
        <p className="share-meta">{formatSize(file.size)}<i />Shared {new Date(file.createdAt).toLocaleDateString()}</p>
        <FilePreview file={file} previewUrl={previewUrl} preview={structuredPreview} status={previewStatus} />
        <div className="share-notice"><Icon name="globe" size={17} /><span>{t("trustNotice")}</span></div>
        <button className="primary-button share-download" onClick={download} disabled={downloading}><Icon name="download" size={18} />{downloading ? t("preparingDownload") : t("download")}</button>
      </>}
    </section>
    <p className="auth-footnote">Shared securely with LumaVault.</p>
  </main>;
}

function FilePreview({ file, previewUrl, preview, status }: { file: StoredFile; previewUrl: string; preview: StructuredPreview | null; status: PreviewStatus }) {
  if (status === "loading" || status === "idle") return <div className="share-preview preview-loading"><span className="page-spinner" /><span>Loading preview</span></div>;
  if (status === "unavailable") return <div className="share-preview preview-unavailable"><Icon name="file" size={24} /><strong>Preview is unavailable</strong><span>You can still download this file.</span></div>;

  if (file.contentType.startsWith("image/")) return <div className="share-preview"><img src={previewUrl} alt={`Preview of ${file.originalName}`} /></div>;
  if (file.contentType.startsWith("video/")) return <div className="share-preview"><video controls preload="metadata"><source src={previewUrl} type={file.contentType} />Your browser cannot play this video.</video></div>;
  if (file.contentType.startsWith("audio/")) return <div className="share-preview audio-share-preview"><Icon name="music" size={34} /><audio controls preload="metadata"><source src={previewUrl} type={file.contentType} />Your browser cannot play this audio.</audio></div>;
  if (file.contentType === "application/pdf") return <div className="share-preview document-frame"><iframe src={previewUrl} title={`Preview of ${file.originalName}`} /></div>;
  if (preview?.kind === "archive") return <div className="share-preview archive-preview"><div><Icon name="file" size={21} /><strong>ZIP archive</strong></div><ul>{preview.entries.map((entry) => <li key={entry}>{entry}</li>)}</ul></div>;
  if (preview?.kind === "text" || preview?.kind === "document") return <div className="share-preview text-preview"><span>{preview.kind === "document" ? "Document preview" : "Text preview"}</span><pre>{preview.content}</pre></div>;
  return null;
}

function LoadingFile() {
  return <div className="share-loading"><span className="page-spinner" /><p>Loading shared file</p></div>;
}

function UnavailableFile({ error }: { error: string }) {
  return <div className="share-state error-state"><span><Icon name="error" size={25} /></span><h1>File unavailable</h1><p>{error}</p><Link className="secondary-link" href="/">Go to homepage</Link></div>;
}

function usesDirectPreview(contentType: string) {
  return contentType.startsWith("image/") || contentType.startsWith("video/") || contentType.startsWith("audio/") || contentType === "application/pdf";
}

async function loadStructuredPreview(shareId: string, file: StoredFile): Promise<StructuredPreview> {
  const { data } = await api.get(`/public/${shareId}/preview-content`, { responseType: "arraybuffer" });

  if (file.contentType === "text/plain") {
    return { kind: "text", content: new TextDecoder().decode(data).slice(0, 20000) };
  }

  const { default: JSZip } = await import("jszip");
  const archive = await JSZip.loadAsync(data);

  if (file.contentType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const documentXml = archive.file("word/document.xml");
    if (!documentXml) throw new Error("Document content is missing");
    const xml = await documentXml.async("text");
    const parsedDocument = new DOMParser().parseFromString(xml, "application/xml");
    const content = Array.from(parsedDocument.getElementsByTagName("w:p"))
      .map((paragraph) => paragraph.textContent?.trim())
      .filter((paragraph): paragraph is string => Boolean(paragraph))
      .join("\n\n");
    return { kind: "document", content: content.slice(0, 20000) || "This document has no readable text." };
  }

  return {
    kind: "archive",
    entries: Object.values(archive.files)
      .filter((entry) => !entry.dir)
      .slice(0, 100)
      .map((entry) => entry.name)
  };
}
