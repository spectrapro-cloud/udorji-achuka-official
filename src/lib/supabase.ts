import 'server-only';

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
const apiSecret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export function supabaseReady() {
  return Boolean(supabaseUrl && apiSecret);
}

function config() {
  if (!supabaseUrl || !apiSecret) {
    throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.');
  }
  return { url: supabaseUrl, key: apiSecret, modernSecret: apiSecret.startsWith('sb_secret_') };
}

function authHeaders(key: string, modernSecret: boolean) {
  return modernSecret ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
}

export async function supabaseRequest(path: string, init: RequestInit = {}) {
  const { url, key, modernSecret } = config();
  const headers = new Headers(init.headers);
  for (const [name, value] of Object.entries(authHeaders(key, modernSecret))) headers.set(name, value);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    cache: 'no-store',
    headers,
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Supabase request failed (${response.status}): ${detail.slice(0, 500)}`);
  }
  return response;
}

export function publicMediaUrl(objectPath: string) {
  const { url } = config();
  return `${url}/storage/v1/object/public/site-media/${objectPath.split('/').map(encodeURIComponent).join('/')}`;
}

export async function uploadSiteMedia(path: string, file: File, bytes: Buffer) {
  const { url, key, modernSecret } = config();
  const response = await fetch(`${url}/storage/v1/object/site-media/${path.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      ...authHeaders(key, modernSecret),
      'Content-Type': file.type,
      'x-upsert': 'false',
    },
    body: new Uint8Array(bytes),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Supabase media upload failed (${response.status}): ${detail.slice(0, 400)}`);
  }
  return publicMediaUrl(path);
}
