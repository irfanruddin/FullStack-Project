export function resolveImageUrl(path, apiBase) {
  if (!path) return null;

  if (path.startsWith("http://") || path.startsWith("https://")) {
    if (
      path.includes("res.cloudinary.com/") &&
      path.includes("/image/upload/") &&
      !path.includes("/image/upload/f_auto,q_auto/")
    ) {
      return path.replace(
        "/image/upload/",
        "/image/upload/f_auto,q_auto/",
      );
    }
    return path;
  }

  return `${apiBase.replace(/\/api\/v1$/, "")}/uploads/${path}`;
}
