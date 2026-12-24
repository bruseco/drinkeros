export type MetaAttribution = { fbc?: string; fbp?: string; source_url?: string };
const MAX_AGE = 90 * 86400000;
export function metaCookie(value: unknown, kind: 'fbc' | 'fbp', now = Date.now()): string | undefined {
  if (typeof value !== 'string' || value.length > 700) return undefined;
  const match = /^fb\.\d+\.(\d{13})\.([A-Za-z0-9_-]+)$/.exec(value);
  if (!match || Number(match[1]) > now + 300000 || now - Number(match[1]) > MAX_AGE) return undefined;
  if (kind === 'fbp' && !/^\d+$/.test(match[2])) return undefined;
  return value;
}
export function metaSourceUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 4096) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['drinkeros.com', 'www.drinkeros.com'].includes(url.hostname) || url.username || url.password) return undefined;
    // Never persist checkout tokens, email, ad query strings or fragments as URLs.
    return url.origin + url.pathname;
  } catch { return undefined; }
}
export function cleanMetaAttribution(value: any, now = Date.now()): MetaAttribution {
  return { fbc: metaCookie(value?.fbc, 'fbc', now), fbp: metaCookie(value?.fbp, 'fbp', now), source_url: metaSourceUrl(value?.source_url) };
}
