/** Resolves a path inside public/ so the site also works when hosted under a sub-path. */
export function assetUrl(path: string): string {
  if (!path || /^(https?:|data:)/.test(path)) return path;
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${base}${path}`;
}
