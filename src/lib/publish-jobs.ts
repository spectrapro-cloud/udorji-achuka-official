import 'server-only';

export type PublishProvider = 'facebook' | 'instagram' | 'youtube' | 'tiktok';
export type PublishJob = {
  id: string;
  promotion_id: string | null;
  provider: PublishProvider;
  status: 'queued' | 'publishing' | 'published' | 'failed' | 'cancelled';
  scheduled_for: string | null;
  published_at: string | null;
  external_post_id: string | null;
  error_code: string | null;
  error_message: string | null;
  attempts: number;
  created_at: string;
  updated_at: string;
};

function config() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Publishing history storage is not configured.');
  return { url, key };
}

async function request(path: string, init?: RequestInit) {
  const { url, key } = config();
  const response = await fetch(url + '/rest/v1/' + path, {
    ...init,
    headers: { apikey: key, 'Content-Type': 'application/json', ...(init?.headers || {}) },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Publishing history storage request failed.');
  return response.status === 204 ? null : response.json();
}

export async function hasRecentPublishAttempt(promotionId: string, provider: PublishProvider): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const rows = await request('social_publish_jobs?select=id&promotion_id=eq.' + encodeURIComponent(promotionId) + '&provider=eq.' + provider + '&status=in.(publishing,published)&created_at=gte.' + encodeURIComponent(since) + '&limit=1') as { id: string }[];
  return rows.length > 0;
}

export async function createPublishJob(promotionId: string, provider: PublishProvider) {
  const rows = await request('social_publish_jobs?select=*&limit=1', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ promotion_id: promotionId, provider, status: 'publishing', attempts: 1 }),
  }) as PublishJob[];
  if (!rows[0]) throw new Error('Could not create publishing history record.');
  return rows[0];
}

export async function finishPublishJob(id: string, update: {
  status: 'publishing' | 'published' | 'failed';
  externalPostId?: string;
  errorCode?: string;
  errorMessage?: string;
}) {
  const row = {
    status: update.status,
    external_post_id: update.externalPostId || null,
    published_at: update.status === 'published' ? new Date().toISOString() : null,
    error_code: update.errorCode || null,
    error_message: update.errorMessage || null,
    updated_at: new Date().toISOString(),
  };
  await request('social_publish_jobs?id=eq.' + encodeURIComponent(id), {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });
}

export async function getPublishJob(id: string): Promise<PublishJob | null> {
  const rows = await request('social_publish_jobs?select=*&id=eq.' + encodeURIComponent(id) + '&limit=1') as PublishJob[];
  return rows[0] || null;
}

export async function listPublishJobs(limit = 50): Promise<PublishJob[]> {
  const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 100);
  return await request('social_publish_jobs?select=*&order=created_at.desc&limit=' + safeLimit) as PublishJob[];
}

export async function createPrivateMediaUrl(mediaUrl: string, expiresIn = 1800): Promise<string> {
  const prefix = 'storage://artist-promotion-private/';
  if (!mediaUrl.startsWith(prefix)) throw new Error('Publishing requires media stored in the private promotion bucket.');
  const objectPath = mediaUrl.slice(prefix.length);
  if (!objectPath || objectPath.includes('..') || !/^[a-zA-Z0-9._/-]+$/.test(objectPath)) {
    throw new Error('The stored media path is invalid.');
  }
  const { url, key } = config();
  const response = await fetch(url + '/storage/v1/object/sign/artist-promotion-private/' + objectPath.split('/').map(encodeURIComponent).join('/'), {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Could not create a temporary private media link.');
  const data = await response.json() as { signedURL?: string };
  if (!data.signedURL) throw new Error('Storage did not return a signed media link.');
  const signed = data.signedURL.startsWith('http') ? data.signedURL : url + '/storage/v1' + (data.signedURL.startsWith('/') ? data.signedURL : '/' + data.signedURL);
  return signed;
}

export async function hasCompletedPublishAttempt(promotionId:string,provider:PublishProvider):Promise<boolean>{
 const rows=await request('social_publish_jobs?select=id&promotion_id=eq.'+encodeURIComponent(promotionId)+'&provider=eq.'+provider+'&status=in.(publishing,published)&limit=1') as {id:string}[];
 return rows.length>0;
}
export async function hasRecentScheduledAttempt(promotionId:string,provider:PublishProvider):Promise<boolean>{
 const since=new Date(Date.now()-60*60*1000).toISOString();
 const rows=await request('social_publish_jobs?select=id&promotion_id=eq.'+encodeURIComponent(promotionId)+'&provider=eq.'+provider+'&status=in.(publishing,published,failed)&created_at=gte.'+encodeURIComponent(since)+'&limit=1') as {id:string}[];
 return rows.length>0;
}
