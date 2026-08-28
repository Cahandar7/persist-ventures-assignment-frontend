export type StoredFile = {
  id: string;
  originalName: string;
  contentType: string;
  size: string;
  isPublic: boolean;
  shareId: string;
  createdAt: string;
  updatedAt: string;
  trashedAt: string | null;
  folderId: string | null;
  previewUrl?: string;
};

export type StoredFolder = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  _count?: { files: number };
};

export const formatSize = (size: string | number) => {
  const value = Number(size);
  if (value >= 1024 * 1024 * 1024) return `${(value / 1024 / 1024 / 1024).toFixed(1)} GB`;
  if (value < 1024 * 1024) return `${Math.ceil(value / 1024)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
};

export const getFileType = (file: StoredFile) => {
  if (file.contentType.startsWith("image/")) return "Image";
  if (file.contentType.startsWith("video/")) return "Video";
  if (file.contentType.startsWith("audio/")) return "Audio";
  if (file.contentType === "application/pdf") return "PDF";
  return file.originalName.split(".").pop()?.toUpperCase() || "File";
};
