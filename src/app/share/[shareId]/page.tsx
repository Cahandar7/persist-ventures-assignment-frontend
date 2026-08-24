"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getErrorMessage } from "@/lib/api";
import { formatSize, type StoredFile } from "@/lib/files";
import { Icon } from "@/components/icon";
import { useToast } from "@/components/toast";

export default function SharePage({ params }: { params: Promise<{ shareId: string }> }) {
  const [file, setFile] = useState<StoredFile | null>(null);
  const [shareId, setShareId] = useState("");
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => { params.then(({ shareId: id }) => { setShareId(id); api.get(`/public/${id}`).then(({ data }) => setFile(data.file)).catch(() => setError("This file is unavailable.")); }); }, [params]);
  async function download() {
    setDownloading(true);
    try {
      const { data } = await api.get(`/public/${shareId}/download`);
      window.location.assign(data.url);
    } catch (err) { showToast(getErrorMessage(err), "error"); }
    finally { setDownloading(false); }
  }

  return <main className="share-page"><Link className="logo" href="/">Persist Ventures</Link><section className="share-card">{error ? <div className="share-state error-state"><span><Icon name="error" size={25} /></span><h1>File unavailable</h1><p>{error}</p><Link className="secondary-link" href="/">Go to homepage</Link></div> : !file ? <div className="share-loading"><span className="page-spinner" /><p>Loading shared file</p></div> : <><span className="shared-file-icon"><Icon name="file" size={28} /></span><span className="share-label">Shared file</span><h1>{file.originalName}</h1><p className="share-meta">{formatSize(file.size)}<i />Shared {new Date(file.createdAt).toLocaleDateString()}</p><div className="share-notice"><Icon name="globe" size={17} /><span>This file was shared publicly. Download it only if you trust the sender.</span></div><button className="primary-button share-download" onClick={download} disabled={downloading}><Icon name="download" size={18} />{downloading ? "Preparing download…" : "Download file"}</button></>}</section><p className="auth-footnote">Shared securely with Persist Ventures.</p></main>;
}
