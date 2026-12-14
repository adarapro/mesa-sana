export function resolveAssetUrl(relPath: string | undefined): string {
  if (!relPath) return "";
  if (/^https?:\/\//i.test(relPath)) return relPath;
  const base = (process.env.NEXT_PUBLIC_IMAGES_BASE_URL ?? "").replace(/\/+$/, "");
  const clean = relPath.startsWith("/") ? relPath : `/${relPath}`;
  return base ? `${base}${clean}` : clean;
}
