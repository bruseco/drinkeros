import { cleanMetaAttribution, metaCookie, type MetaAttribution } from '../../supabase/functions/_shared/metaAttribution';
const KEY = 'drinkeros:meta-attribution:v1';
let memory: MetaAttribution = {};
const cookie = (key: string) => {
  try { return decodeURIComponent(document.cookie.split('; ').find(v => v.startsWith(key + '='))?.slice(key.length + 1) || ''); } catch { return ''; }
};
export function metaCheckoutTracking(): MetaAttribution {
  if (typeof window === 'undefined' || !window.__META_PIXEL_READY__ || (window.location.pathname === '/rand/obrigado' && new URLSearchParams(window.location.search).get('demo') === '1')) return {};
  let saved = memory;
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* Memory-only fallback. */ }
  const prior = cleanMetaAttribution(saved);
  const fbclid = new URLSearchParams(window.location.search).get('fbclid');
  const existingFbc = prior.fbc || metaCookie(cookie('_fbc'), 'fbc');
  const fbc = fbclid && /^[A-Za-z0-9_-]{1,512}$/.test(fbclid)
    ? existingFbc?.split('.').slice(3).join('.') === fbclid ? existingFbc : `fb.1.${Date.now()}.${fbclid}`
    : existingFbc;
  const next = cleanMetaAttribution({ fbc, fbp: metaCookie(cookie('_fbp'), 'fbp') || prior.fbp, source_url: window.location.href });
  memory = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Storage is optional. */ }
  return next;
}
