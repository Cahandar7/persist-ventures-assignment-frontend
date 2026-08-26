"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { FileList } from "@/components/file-list";
import { UploadForm } from "@/components/upload-form";
import { api, getErrorMessage, getTokenEmail } from "@/lib/api";
import { formatSize, type StoredFile } from "@/lib/files";
import { Icon, type IconName } from "@/components/icon";
import { Brand } from "@/components/brand";
import { PreferenceControls, usePreferences } from "@/components/preferences";
import { useToast } from "@/components/toast";

type Section = "files" | "shared" | "recent" | "trash";
const RECENT_BOUNDARY = Date.now() - 30 * 24 * 60 * 60 * 1000;

export default function DashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { t } = usePreferences();
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [storageLimit, setStorageLimit] = useState(5 * 1024 * 1024 * 1024);
  const [email, setEmail] = useState("");
  const [section, setSection] = useState<Section>("files");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { router.replace("/login"); return; }
    api.get("/files")
      .then(({ data }) => {
        setEmail(getTokenEmail());
        setFiles(data.files ?? []);
        setStorageLimit(Number(data.storage?.limit) || 5 * 1024 * 1024 * 1024);
      })
      .catch((error) => {
        if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) {
          localStorage.removeItem("token");
          router.replace("/login");
          return;
        }
        setLoadError(getErrorMessage(error));
      })
      .finally(() => setLoading(false));
  }, [router]);

  const activeFiles = files.filter((file) => !file.trashedAt);
  const trashedFiles = files.filter((file) => file.trashedAt);
  const usedStorage = files.reduce((total, file) => total + Number(file.size), 0);
  const sharedCount = activeFiles.filter((file) => file.isPublic).length;

  const visibleFiles = useMemo(() => {
    const base = section === "trash" ? files.filter((file) => file.trashedAt)
      : files.filter((file) => !file.trashedAt && (section === "shared" ? file.isPublic : section === "recent" ? new Date(file.createdAt).getTime() >= RECENT_BOUNDARY : true));

    return base.filter((file) => {
      if (search && !file.originalName.toLowerCase().includes(search.toLowerCase())) return false;
      if (section !== "trash" && visibility === "public" && !file.isPublic) return false;
      if (section !== "trash" && visibility === "private" && file.isPublic) return false;
      const created = new Date(file.createdAt);
      if (dateFrom && created < new Date(`${dateFrom}T00:00:00`)) return false;
      if (dateTo && created > new Date(`${dateTo}T23:59:59`)) return false;
      return true;
    });
  }, [dateFrom, dateTo, files, search, section, visibility]);

  const sectionStorageUsed = visibleFiles.reduce((total, file) => total + Number(file.size), 0);
  const sectionSharedCount = visibleFiles.filter((file) => file.isPublic).length;

  const sectionTitle = section === "shared" ? t("sharedTitle") : section === "recent" ? t("recentTitle") : section === "trash" ? t("trashTitle") : t("filesTitle");

  function logout() {
    localStorage.removeItem("token");
    router.replace("/");
  }

  function updateFile(file: StoredFile) {
    setFiles((current) => current.some((item) => item.id === file.id) ? current.map((item) => item.id === file.id ? file : item) : [file, ...current]);
  }

  async function emptyTrash() {
    try {
      await api.delete("/files/trash");
      setFiles((current) => current.filter((file) => !file.trashedAt));
      showToast("Trash emptied.", "success");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
  }

  async function deleteAccount() {
    setDeletingAccount(true);
    try {
      await api.delete("/auth/me");
      localStorage.removeItem("token");
      router.replace("/");
    } catch (error) {
      showToast(getErrorMessage(error), "error");
      setDeletingAccount(false);
    }
  }

  function chooseSection(next: Section) {
    setSection(next);
    setSidebarOpen(false);
    setSearch(""); setVisibility("all"); setDateFrom(""); setDateTo("");
  }

  if (loading) return <main className="loading-screen"><Brand /><span className="page-spinner" /><p>Loading your workspace</p></main>;

  return <main className="dashboard-shell">
    <aside className={`sidebar${sidebarOpen ? " open" : ""}`}>
      <div className="sidebar-brand"><Brand /></div>
      <nav className="sidebar-nav">
        <SidebarButton icon="home" label={t("files")} active={section === "files"} onClick={() => chooseSection("files")} count={activeFiles.length} />
        <SidebarButton icon="globe" label={t("shared")} active={section === "shared"} onClick={() => chooseSection("shared")} count={sharedCount} />
        <SidebarButton icon="clock" label={t("recent")} active={section === "recent"} onClick={() => chooseSection("recent")} />
        <SidebarButton icon="trash" label={t("trash")} active={section === "trash"} onClick={() => chooseSection("trash")} count={trashedFiles.length} />
      </nav>
      <div className="sidebar-storage"><div><span>{t("storage")}</span><strong>{Math.round((usedStorage / storageLimit) * 100)}%</strong></div><div className="storage-track"><i style={{ width: `${Math.min(100, (usedStorage / storageLimit) * 100)}%` }} /></div><p>{formatSize(usedStorage)} / {formatSize(storageLimit)}</p></div>
      <div className="sidebar-bottom"><PreferenceControls /><small>LumaVault · Cloud workspace</small></div>
    </aside>
    {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}

    <section className="dashboard-content">
      <header className="dashboard-topbar">
        <button className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label={t("menu")}><Icon name="menu" /></button>
        <div className="mobile-brand"><Brand /></div>
        <div className="account-area">
          <button className="account-trigger" onClick={() => setAccountOpen((open) => !open)} aria-expanded={accountOpen}><span className="avatar">{email.charAt(0).toUpperCase()}</span><span className="account-copy"><strong>{email}</strong><small>{t("workspace")}</small></span><Icon name="more" size={18} /></button>
          {accountOpen && <div className="account-dropdown"><button onClick={logout}><Icon name="logout" size={16} />{t("logout")}</button><button className="danger" onClick={() => { setAccountOpen(false); setDeleteAccountOpen(true); }}><Icon name="trash" size={16} />{t("deleteAccount")}</button></div>}
        </div>
      </header>

      <div className="dashboard-main">
        <section className="dashboard-heading"><div><span>{t("overview")}</span><h1>{sectionTitle}</h1><p>{section === "trash" ? "Restore files or remove them permanently." : t("filesSubtitle")}</p></div>{section === "trash" && trashedFiles.length > 0 && <button className="secondary-button empty-trash-button" onClick={emptyTrash}><Icon name="trash" size={15} />{t("emptyTrash")}</button>}</section>
        {loadError && <p className="dashboard-error" role="alert">{loadError}</p>}

        <section className="summary-grid">
          <SummaryCard icon="folder" label={t("totalFiles")} value={String(visibleFiles.length)} />
          <SummaryCard icon="lock" label={t("storage")} value={`${formatSize(sectionStorageUsed)} / ${formatSize(storageLimit)}`} progress={(sectionStorageUsed / storageLimit) * 100} />
          <SummaryCard icon="globe" label={t("sharedFiles")} value={String(sectionSharedCount)} />
        </section>

        {section === "files" && <UploadForm onComplete={updateFile} availableStorage={Math.max(0, storageLimit - usedStorage)} />}

        <section className="filter-bar">
          <label className="search-field"><Icon name="search" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} /></label>
          {section !== "trash" && <label><span>{t("visibility")}</span><select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option value="all">{t("all")}</option><option value="private">{t("private")}</option><option value="public">{t("public")}</option></select></label>}
          <label><span>{t("from")}</span><input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
          <label><span>{t("to")}</span><input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
          {(search || visibility !== "all" || dateFrom || dateTo) && <button className="clear-filters" onClick={() => { setSearch(""); setVisibility("all"); setDateFrom(""); setDateTo(""); }}><Icon name="close" size={14} />{t("clear")}</button>}
        </section>

        <FileList key={section} files={visibleFiles} trash={section === "trash"} onChange={updateFile} onRemove={(id) => setFiles((current) => current.filter((file) => file.id !== id))} />
      </div>
    </section>

    {deleteAccountOpen && <div className="modal-backdrop"><div className="confirm-modal" role="dialog" aria-modal="true"><span className="danger-icon"><Icon name="user" size={21} /></span><h3>{t("deleteAccountTitle")}</h3><p>{t("deleteAccountText")}</p><div><button className="secondary-button" onClick={() => setDeleteAccountOpen(false)}>{t("cancel")}</button><button className="danger-button" onClick={deleteAccount} disabled={deletingAccount}>{deletingAccount ? t("wait") : t("deleteAccount")}</button></div></div></div>}
  </main>;
}

function SidebarButton({ icon, label, active, count, onClick }: { icon: IconName; label: string; active: boolean; count?: number; onClick: () => void }) {
  return <button className={active ? "active" : ""} onClick={onClick}><Icon name={icon} size={18} /><span>{label}</span>{count !== undefined && <small>{count}</small>}</button>;
}

function SummaryCard({ icon, label, value, progress }: { icon: IconName; label: string; value: string; progress?: number }) {
  return <article className="summary-card"><span className="summary-icon"><Icon name={icon} size={19} /></span><div><span>{label}</span><strong>{value}</strong>{progress !== undefined && <div className="summary-progress"><i style={{ width: `${Math.min(100, progress)}%` }} /></div>}</div></article>;
}
