import { cleanMetaAttribution } from './metaAttribution.ts';
function clientIp(req: Request) {
  const value = (req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || '').trim();
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(value) && value.split('.').every(n => Number(n) <= 255)) return value;
  try { if (/^[0-9a-fA-F:]+$/.test(value)) { new URL(`http://[${value}]/`); return value; } } catch { /* Invalid proxy header. */ }
  return undefined;
}
export async function saveMetaTrackingContext(db: any, reference: string, input: unknown, req: Request) {
  if (!input || typeof input !== 'object' || !reference || reference.length > 300) return;
  const clean = cleanMetaAttribution(input);
  if (!clean.source_url) return;
  try {
    const settings = await db.from('tracking_settings').select('facebook_pixel_enabled').limit(1).maybeSingle();
    if (settings.error || !settings.data?.facebook_pixel_enabled) return;
    const { error } = await db.from('payment_tracking_contexts').upsert({ reference, ...clean,
      client_ip: clientIp(req), user_agent: req.headers.get('user-agent')?.slice(0, 1024) || undefined,
    }, { onConflict: 'reference', ignoreDuplicates: true });
    if (error) console.warn('[meta-attribution] context save failed');
  } catch { console.warn('[meta-attribution] context save failed'); }
}
export async function readMetaTrackingContext(db: any, reference?: string | null) {
  if (!reference) return null;
  try {
    const { data, error } = await db.from('payment_tracking_contexts')
      .select('fbc,fbp,source_url,client_ip,user_agent').eq('reference', reference)
      .gt('expires_at', new Date().toISOString()).maybeSingle();
    if (error || !data) return null;
    return { ...cleanMetaAttribution(data), client_ip: data.client_ip, user_agent: data.user_agent };
  } catch { return null; }
}
