"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileList } from "@/components/file-list";
import { UploadForm } from "@/components/upload-form";
import { api } from "@/lib/api";
import { formatSize, type StoredFile } from "@/lib/files";
import { Icon } from "@/components/icon";

export default function DashboardPage() {
  const router = useRouter();
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("token")) { router.replace("/login"); return; }
    Promise.all([api.get("/auth/me"), api.get("/files")])
      .then(([user, fileResponse]) => { setEmail(user.data.user.email); setFiles(fileResponse.data.files); })
      .catch(() => { localStorage.removeItem("token"); router.replace("/login"); })
      .finally(() => setLoading(false));
  }, [router]);

  function logout() { localStorage.removeItem("token"); router.replace("/"); }
  if (loading) return <main className="loading-screen"><span className="logo">Persist Ventures</span><span className="page-spinner" /><p>Loading your workspace</p></main>;

  const totalSize = files.reduce((total, file) => total + Number(file.size), 0);
  const publicFiles = files.filter((file) => file.isPublic).length;
  const initial = email.charAt(0).toUpperCase();

  return <main className="dashboard-page">
    <header className="dashboard-nav">
      <div className="dashboard-nav-inner"><span className="logo">Persist Ventures</span><div className="account-menu"><span className="avatar">{initial}</span><div className="account-copy"><strong>{email}</strong><span>Personal workspace</span></div><button className="sign-out" onClick={logout}><Icon name="logout" size={17} /><span>Sign out</span></button></div></div>
    </header>
    <div className="dashboard-main">
      <section className="dashboard-heading"><div><h1>Your files</h1><p>Store and share your files securely.</p></div></section>
      <section className="summary-grid">
        <SummaryCard icon="file" label="Total files" value={String(files.length)} />
        <SummaryCard icon="lock" label="Storage used" value={formatSize(totalSize)} />
        <SummaryCard icon="globe" label="Shared files" value={String(publicFiles)} />
      </section>
      <UploadForm onComplete={(file) => setFiles((current) => [file, ...current])} />
      <FileList files={files} onChange={setFiles} />
    </div>
  </main>;
}

function SummaryCard({ icon, label, value }: { icon: "file" | "lock" | "globe"; label: string; value: string }) {
  return <article className="summary-card"><span className="summary-icon"><Icon name={icon} size={19} /></span><div><span>{label}</span><strong>{value}</strong></div></article>;
}
