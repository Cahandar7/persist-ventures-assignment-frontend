"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { FileList } from "@/components/file-list";
import { UploadForm } from "@/components/upload-form";
import { api, getErrorMessage, getTokenEmail } from "@/lib/api";
import { formatSize, type StoredFile, type StoredFolder } from "@/lib/files";
import { Icon, type IconName } from "@/components/icon";
import { Brand } from "@/components/brand";
import { PreferenceControls, usePreferences } from "@/components/preferences";
import { useToast } from "@/components/toast";

type Section = "files" | "shared" | "recent" | "trash";
type FolderDialog = { mode: "create" } | { mode: "rename"; folder: StoredFolder };
const RECENT_BOUNDARY = Date.now() - 30 * 24 * 60 * 60 * 1000;
const DEFAULT_STORAGE_LIMIT = 3 * 1024 * 1024 * 1024;

export default function DashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { t } = usePreferences();
  const profileRef = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [folders, setFolders] = useState<StoredFolder[]>([]);
  const [storageLimit, setStorageLimit] = useState(DEFAULT_STORAGE_LIMIT);
  const [email, setEmail] = useState("");
  const [section, setSection] = useState<Section>("files");
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [folderDialog, setFolderDialog] = useState<FolderDialog | null>(null);
  const [folderName, setFolderName] = useState("");
  const [folderBusy, setFolderBusy] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<StoredFolder | null>(null);
  const [dragFolderId, setDragFolderId] = useState<string | null>(null);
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
        setFolders(data.folders ?? []);
        setStorageLimit(Number(data.storage?.limit) || DEFAULT_STORAGE_LIMIT);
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

  useEffect(() => {
    function closeProfile(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setAccountOpen(false);
    }
    document.addEventListener("mousedown", closeProfile);
    return () => document.removeEventListener("mousedown", closeProfile);
  }, []);

  const activeFiles = files.filter((file) => !file.trashedAt);
  const trashedFiles = files.filter((file) => file.trashedAt);
  const usedStorage = files.reduce((total, file) => total + Number(file.size), 0);
  const sharedCount = activeFiles.filter((file) => file.isPublic).length;
  const currentFolder = folders.find((folder) => folder.id === activeFolderId);

  const visibleFiles = useMemo(() => {
    const base = section === "trash"
      ? files.filter((file) => file.trashedAt)
      : files.filter((file) => !file.trashedAt
        && (section === "shared" ? file.isPublic : true)
        && (section === "recent" ? new Date(file.createdAt).getTime() >= RECENT_BOUNDARY : true)
        && (section === "files" && activeFolderId ? file.folderId === activeFolderId : true));

    return base.filter((file) => {
      if (search && !file.originalName.toLowerCase().includes(search.toLowerCase())) return false;
      if (section !== "trash" && visibility === "public" && !file.isPublic) return false;
      if (section !== "trash" && visibility === "private" && file.isPublic) return false;
      const created = new Date(file.createdAt);
      if (dateFrom && created < new Date(`${dateFrom}T00:00:00`)) return false;
      if (dateTo && created > new Date(`${dateTo}T23:59:59`)) return false;
      return true;
    });
  }, [activeFolderId, dateFrom, dateTo, files, search, section, visibility]);

  const sectionSharedCount = visibleFiles.filter((file) => file.isPublic).length;
  const sectionTitle = currentFolder?.name ?? (section === "shared" ? t("sharedTitle") : section === "recent" ? t("recentTitle") : section === "trash" ? t("trashTitle") : t("filesTitle"));

  function logout() {
    localStorage.removeItem("token");
    router.replace("/");
  }

  function updateFile(file: StoredFile) {
    setFiles((current) => current.some((item) => item.id === file.id) ? current.map((item) => item.id === file.id ? file : item) : [file, ...current]);
  }

  function resetFilters() {
    setSearch(""); setVisibility("all"); setDateFrom(""); setDateTo("");
  }

  function chooseSection(next: Section) {
    setSection(next);
    setActiveFolderId(null);
    setSidebarOpen(false);
    resetFilters();
  }

  function chooseFolder(id: string) {
    setSection("files");
    setActiveFolderId(id);
    setSidebarOpen(false);
    resetFilters();
  }

  async function moveDroppedFile(event: React.DragEvent, folderId: string | null) {
    event.preventDefault();
    setDragFolderId(null);
    const fileId = event.dataTransfer.getData("application/x-lumavault-file");
    if (!fileId) return;
    try {
      const { data } = await api.patch(`/files/${fileId}/folder`, { folderId });
      updateFile(data.file);
      showToast(folderId ? t("fileMovedFolder") : t("fileMovedAll"), "success");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
  }

  function openCreateFolder() {
    setFolderName("");
    setFolderDialog({ mode: "create" });
  }

  function openRenameFolder(folder: StoredFolder) {
    setFolderName(folder.name);
    setFolderDialog({ mode: "rename", folder });
  }

  async function saveFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!folderDialog) return;
    setFolderBusy(true);
    try {
      if (folderDialog.mode === "create") {
        const { data } = await api.post("/folders", { name: folderName });
        setFolders((current) => [...current, data.folder].sort((a, b) => a.name.localeCompare(b.name)));
        showToast(t("folderCreated"), "success");
      } else {
        const { data } = await api.patch(`/folders/${folderDialog.folder.id}`, { name: folderName });
        setFolders((current) => current.map((folder) => folder.id === data.folder.id ? data.folder : folder).sort((a, b) => a.name.localeCompare(b.name)));
        showToast(t("folderRenamed"), "success");
      }
      setFolderDialog(null);
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setFolderBusy(false); }
  }

  async function deleteFolder() {
    if (!folderToDelete) return;
    setFolderBusy(true);
    try {
      await api.delete(`/folders/${folderToDelete.id}`);
      setFiles((current) => current.map((file) => file.folderId === folderToDelete.id ? { ...file, folderId: null } : file));
      setFolders((current) => current.filter((folder) => folder.id !== folderToDelete.id));
      if (activeFolderId === folderToDelete.id) setActiveFolderId(null);
      setFolderToDelete(null);
      showToast(t("folderDeleted"), "success");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setFolderBusy(false); }
  }

  async function emptyTrash() {
    try {
      await api.delete("/files/trash");
      setFiles((current) => current.filter((file) => !file.trashedAt));
      showToast(t("trashEmptied"), "success");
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

  if (loading) return <main className="loading-screen"><Brand /><span className="page-spinner" /><p>{t("loadingWorkspace")}</p></main>;

  return <main className="dashboard-shell">
    <aside className={`sidebar${sidebarOpen ? " open" : ""}`}>
      <div className="sidebar-brand"><Brand href="/dashboard" /></div>
      <nav className="sidebar-nav">
        <SidebarButton icon="home" label={t("files")} active={section === "files" && !activeFolderId} onClick={() => chooseSection("files")} count={activeFiles.length} onDrop={(event) => moveDroppedFile(event, null)} />
        <SidebarButton icon="globe" label={t("shared")} active={section === "shared"} onClick={() => chooseSection("shared")} count={sharedCount} />
        <SidebarButton icon="clock" label={t("recent")} active={section === "recent"} onClick={() => chooseSection("recent")} />
        <SidebarButton icon="trash" label={t("trash")} active={section === "trash"} onClick={() => chooseSection("trash")} count={trashedFiles.length} />
      </nav>

      <div className="folder-nav-heading"><span>{t("folders")}</span><button onClick={openCreateFolder} title={t("newFolder")}><Icon name="plus" size={15} /></button></div>
      <div className="folder-nav">
        {folders.length === 0 ? <p>{t("noFoldersYet")}</p> : folders.map((folder) => {
          const count = activeFiles.filter((file) => file.folderId === folder.id).length;
          return <div className={`folder-nav-item${activeFolderId === folder.id ? " active" : ""}${dragFolderId === folder.id ? " drag-over" : ""}`} key={folder.id} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setDragFolderId(folder.id); }} onDragLeave={() => setDragFolderId(null)} onDrop={(event) => moveDroppedFile(event, folder.id)}>
            <button className="folder-open" onClick={() => chooseFolder(folder.id)}><Icon name="folder" size={16} /><span>{folder.name}</span><small>{count}</small></button>
            <button className="folder-more" onClick={() => openRenameFolder(folder)} title={t("renameFolder")}><Icon name="edit" size={13} /></button>
            <button className="folder-more danger" onClick={() => setFolderToDelete(folder)} title={t("deleteFolder")}><Icon name="trash" size={13} /></button>
          </div>;
        })}
      </div>

      <div className="sidebar-storage"><div><span>{t("storageGlobal")}</span><strong>{Math.round((usedStorage / storageLimit) * 100)}%</strong></div><div className="storage-track"><i style={{ width: `${Math.min(100, (usedStorage / storageLimit) * 100)}%` }} /></div><p>{formatSize(usedStorage)} / {formatSize(storageLimit)}</p><small>{t("trashIncludedUsage")}</small></div>
      <div className="sidebar-bottom"><PreferenceControls /><small>LumaVault · {t("privateWorkspace")}</small></div>
    </aside>
    {sidebarOpen && <button className="sidebar-backdrop" aria-label={t("closeMenu")} onClick={() => setSidebarOpen(false)} />}

    <section className="dashboard-content">
      <header className="dashboard-topbar">
        <button className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label={t("menu")}><Icon name="menu" /></button>
        <div className="mobile-brand"><Brand href="/dashboard" /></div>
        <div className="topbar-context"><span>{t("secureWorkspace")}</span><i /></div>
        <div className="account-area" ref={profileRef}>
          <button className="account-trigger profile-only" onClick={() => setAccountOpen((open) => !open)} aria-label={t("profile")} aria-expanded={accountOpen}><span className="avatar">{email.charAt(0).toUpperCase()}</span><Icon name="chevronDown" size={15} /></button>
          {accountOpen && <div className="account-dropdown">
            <div className="profile-summary"><span className="avatar">{email.charAt(0).toUpperCase()}</span><div><strong>{email}</strong><small>{t("workspace")}</small></div></div>
            <div className="account-divider" />
            <button onClick={logout}><Icon name="logout" size={16} />{t("logout")}</button>
            <button className="danger" onClick={() => { setAccountOpen(false); setDeleteAccountOpen(true); }}><Icon name="trash" size={16} />{t("deleteAccount")}</button>
          </div>}
        </div>
      </header>

      <div className="dashboard-main">
        <section className="dashboard-heading"><div><span>{currentFolder ? t("folders") : t("overview")}</span><h1>{sectionTitle}</h1><p>{currentFolder ? t("filesInsideFolder").replace("{folder}", currentFolder.name) : section === "trash" ? t("trashHeading") : t("filesSubtitle")}</p></div><div className="heading-actions">{section === "files" && <button className="secondary-button" onClick={openCreateFolder}><Icon name="folder" size={16} />{t("newFolder")}</button>}{section === "trash" && trashedFiles.length > 0 && <button className="secondary-button empty-trash-button" onClick={emptyTrash}><Icon name="trash" size={15} />{t("emptyTrash")}</button>}</div></section>
        {loadError && <p className="dashboard-error" role="alert">{loadError}</p>}

        <section className="summary-grid">
          <SummaryCard icon="folder" label={t("totalFiles")} value={String(visibleFiles.length)} detail={currentFolder ? currentFolder.name : sectionTitle} />
          <SummaryCard icon="database" label={t("storageGlobal")} value={`${formatSize(usedStorage)} / ${formatSize(storageLimit)}`} progress={(usedStorage / storageLimit) * 100} detail={t("includesTrash")} />
          <SummaryCard icon="globe" label={t("sharedFiles")} value={String(sectionSharedCount)} detail={t("publicLinksView")} />
        </section>

        {section === "files" && <UploadForm onComplete={updateFile} availableStorage={Math.max(0, storageLimit - usedStorage)} folderId={activeFolderId} />}

        {section === "files" && !activeFolderId && folders.length > 0 && <section className="folder-overview"><div className="section-heading"><div><h2>{t("folders")}</h2><p>{t("dragRowsToFolders")}</p></div></div><div className="folder-grid">{folders.map((folder) => <button key={folder.id} className={dragFolderId === folder.id ? "drag-over" : ""} onClick={() => chooseFolder(folder.id)} onDragOver={(event) => { event.preventDefault(); setDragFolderId(folder.id); }} onDragLeave={() => setDragFolderId(null)} onDrop={(event) => moveDroppedFile(event, folder.id)}><span><Icon name="folder" size={21} /></span><div><strong>{folder.name}</strong><small>{t("filesCount").replace("{count}", String(activeFiles.filter((file) => file.folderId === folder.id).length))}</small></div><Icon name="chevronRight" size={15} /></button>)}</div></section>}

        <section className="files-section">
          <div className="section-heading"><div><h2>{sectionTitle}</h2><p>{visibleFiles.length} {visibleFiles.length === 1 ? t("item") : t("items")}</p></div></div>
          <section className="filter-bar">
            <label className="search-field"><Icon name="search" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} /></label>
            {section !== "trash" && <label><span>{t("filterVisibility")}</span><select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option value="all">{t("all")}</option><option value="private">{t("private")}</option><option value="public">{t("public")}</option></select></label>}
            <label><span>{t("from")}</span><input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
            <label><span>{t("to")}</span><input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
            {(search || visibility !== "all" || dateFrom || dateTo) && <button className="clear-filters" onClick={resetFilters}><Icon name="close" size={14} />{t("clear")}</button>}
          </section>

          <FileList key={`${section}-${activeFolderId ?? "all"}`} files={visibleFiles} folders={folders} trash={section === "trash"} onChange={updateFile} onRemove={(id) => setFiles((current) => current.filter((file) => file.id !== id))} />
        </section>
      </div>
    </section>

    {folderDialog && <div className="modal-backdrop" role="presentation" onMouseDown={() => setFolderDialog(null)}><form className="confirm-modal" onSubmit={saveFolder} onMouseDown={(event) => event.stopPropagation()}><span className="modal-icon"><Icon name="folder" size={21} /></span><h3>{folderDialog.mode === "create" ? t("createFolder") : t("renameFolder")}</h3><label className="form-field"><span>{t("folderName")}</span><input value={folderName} onChange={(event) => setFolderName(event.target.value)} autoFocus maxLength={60} required /></label><div><button type="button" className="secondary-button" onClick={() => setFolderDialog(null)}>{t("cancel")}</button><button className="primary-button" disabled={folderBusy}>{folderBusy ? t("wait") : folderDialog.mode === "create" ? t("createFolder") : t("renameFolder")}</button></div></form></div>}
    {folderToDelete && <div className="modal-backdrop" role="presentation" onMouseDown={() => setFolderToDelete(null)}><div className="confirm-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><span className="danger-icon"><Icon name="trash" size={21} /></span><h3>{t("deleteFolder")}?</h3><p><strong>{folderToDelete.name}</strong><br />{t("deleteFolderText")}</p><div><button className="secondary-button" onClick={() => setFolderToDelete(null)}>{t("cancel")}</button><button className="danger-button" onClick={deleteFolder} disabled={folderBusy}>{t("deleteFolder")}</button></div></div></div>}
    {deleteAccountOpen && <div className="modal-backdrop" role="presentation" onMouseDown={() => setDeleteAccountOpen(false)}><div className="confirm-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><span className="danger-icon"><Icon name="user" size={21} /></span><h3>{t("deleteAccountTitle")}</h3><p>{t("deleteAccountText")}</p><div><button className="secondary-button" onClick={() => setDeleteAccountOpen(false)}>{t("cancel")}</button><button className="danger-button" onClick={deleteAccount} disabled={deletingAccount}>{deletingAccount ? t("wait") : t("deleteAccount")}</button></div></div></div>}
  </main>;
}

function SidebarButton({ icon, label, active, count, onClick, onDrop }: { icon: IconName; label: string; active: boolean; count?: number; onClick: () => void; onDrop?: (event: React.DragEvent) => void }) {
  return <button className={active ? "active" : ""} onClick={onClick} onDragOver={onDrop ? (event) => event.preventDefault() : undefined} onDrop={onDrop}><Icon name={icon} size={18} /><span>{label}</span>{count !== undefined && <small>{count}</small>}</button>;
}

function SummaryCard({ icon, label, value, progress, detail }: { icon: IconName; label: string; value: string; progress?: number; detail: string }) {
  return <article className="summary-card"><span className="summary-icon"><Icon name={icon} size={19} /></span><div><span>{label}</span><strong>{value}</strong>{progress !== undefined && <div className="summary-progress"><i style={{ width: `${Math.min(100, progress)}%` }} /></div>}<small>{detail}</small></div></article>;
}
