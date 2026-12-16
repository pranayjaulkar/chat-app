export const fileUrl = (path?: string | null) => {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return path;
};

export const formatSize = (bytes?: number | null) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

export const isImage = (type?: string | null) => !!type && type.startsWith("image/");
