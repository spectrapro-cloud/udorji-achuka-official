import 'server-only';

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function supabaseReady() {
  return Boolean(supabaseUrl && serviceKey);
}

function config() {
  if (!supabaseUrl || !serviceKey) {
    throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  }
  return { url: supabaseUrl, key: serviceKey };
}

export async function supabaseRequest(path: string, init: RequestInit = {}) {
  const { url, key } = config();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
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
  const { url, key } = config();
  const response = await fetch(`${url}/storage/v1/object/site-media/${path.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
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
