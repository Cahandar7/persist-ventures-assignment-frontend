export type StoredFile = {
  id: string;
  originalName: string;
  contentType: string;
  size: string;
  isPublic: boolean;
  shareId: string;
  createdAt: string;
};

export const formatSize = (size: string | number) => {
  const value = Number(size);
  if (value < 1024 * 1024) return `${Math.ceil(value / 1024)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
};
