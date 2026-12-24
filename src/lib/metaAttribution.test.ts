import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { metaCheckoutTracking } from './metaAttribution';
import { metaCookie, metaSourceUrl } from '../../supabase/functions/_shared/metaAttribution';
const KEY = 'drinkeros:meta-attribution:v1';
beforeEach(() => { const data=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)||null,setItem:(k:string,v:string)=>data.set(k,v),removeItem:(k:string)=>data.delete(k)}); window.__META_PIXEL_READY__ = true; window.history.replaceState({}, '', '/rand'); document.cookie = '_fbc=; Max-Age=0; path=/'; document.cookie = '_fbp=; Max-Age=0; path=/'; });
afterEach(() => {vi.restoreAllMocks();vi.unstubAllGlobals();});
it('preserves a real ad click through a full checkout navigation without resetting its timestamp', () => {
  const now = Date.now(); vi.spyOn(Date, 'now').mockReturnValue(now);
  window.history.replaceState({}, '', '/rand?fbclid=Real_click-123&email=private');
  const first = metaCheckoutTracking();
  expect(first.fbc).toBe(`fb.1.${now}.Real_click-123`);
  vi.mocked(Date.now).mockReturnValue(now + 60000);
  window.history.replaceState({}, '', '/checkout/combo/rand?rand_offer=secret');
  expect(metaCheckoutTracking().fbc).toBe(first.fbc);
  window.history.replaceState({}, '', '/rand?fbclid=Real_click-123');
  expect(metaCheckoutTracking().fbc).toBe(first.fbc);
});
it('never invents click/browser IDs for an organic visitor and respects disabled Pixel and safe demo', () => {
  expect(metaCheckoutTracking().fbc).toBeUndefined(); expect(metaCheckoutTracking().fbp).toBeUndefined();
  window.__META_PIXEL_READY__ = false;
  window.history.replaceState({}, '', '/rand?fbclid=real');
  expect(metaCheckoutTracking()).toEqual({});
  window.__META_PIXEL_READY__ = true;
  window.history.replaceState({}, '', '/rand/obrigado?demo=1&fbclid=real');
  const before = localStorage.getItem(KEY); expect(metaCheckoutTracking()).toEqual({}); expect(localStorage.getItem(KEY)).toBe(before);
});
it('validates cookies and strips query strings from production source URLs', () => {
  const now = Date.now();
  expect(metaCookie(`fb.1.${now}.123456`, 'fbp', now)).toBeTruthy();
  expect(metaCookie(`fb.1.${now}.letters`, 'fbp', now)).toBeUndefined();
  expect(metaCookie(`fb.1.${now - 91 * 86400000}.abc`, 'fbc', now)).toBeUndefined();
  expect(metaSourceUrl('https://drinkeros.com/checkout/combo/rand?email=private&rand_offer=secret#x')).toBe('https://drinkeros.com/checkout/combo/rand');
  for (const bad of ['https://evil.test/rand', 'https://drinkeros.com.evil.test/rand', 'http://drinkeros.com/rand', 'https://user:pass@drinkeros.com/rand']) expect(metaSourceUrl(bad)).toBeUndefined();
});
