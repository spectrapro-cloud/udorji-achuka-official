import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/auth';
import { listPromotions } from '@/lib/promotions';
import { getConnection } from '@/lib/social-connections';
import { createPrivateMediaUrl, createPublishJob, finishPublishJob, hasRecentPublishAttempt, type PublishProvider } from '@/lib/publish-jobs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type GraphResult = { id?: string; error?: { message?: string; code?: number } };

async function graphPost(path: string, fields: Record<string, string>): Promise<GraphResult> {
  const form = new URLSearchParams(fields);
  const response = await fetch('https://graph.facebook.com/v27.0/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
    cache: 'no-store',
    signal: AbortSignal.timeout(45000),
  });
  const data = await response.json() as GraphResult;
  if (!response.ok || data.error || !data.id) {
    throw new Error(data.error?.message || 'The Meta publishing request failed.');
  }
  return data;
}

async function publishFacebook(input: { title: string; caption: string; kind: string; mediaUrl: string }, connection: NonNullable<Awaited<ReturnType<typeof getConnection>>>) {
  const pageId = connection.provider_account_id;
  const token = connection.accessToken;
  if (!input.mediaUrl) {
    const result = await graphPost(pageId + '/feed', { message: input.caption, access_token: token });
    return result.id!;
  }
  const signedUrl = await createPrivateMediaUrl(input.mediaUrl);
  const file = input.mediaUrl.toLowerCase();
  if (/\.(jpg|jpeg|png|webp)$/.test(file)) {
    const result = await graphPost(pageId + '/photos', { url: signedUrl, caption: input.caption, access_token: token });
    return result.id!;
  }
  if (/\.(mp4|mov|webm)$/.test(file)) {
    const result = await graphPost(pageId + '/videos', { file_url: signedUrl, description: input.caption, title: input.title, access_token: token });
    return result.id!;
  }
  throw new Error('Facebook publishing supports text, image and video campaigns. Audio-only uploads need a video artwork package.');
}

async function publishInstagram(input: { caption: string; mediaUrl: string }, connection: NonNullable<Awaited<ReturnType<typeof getConnection>>>) {
  if (!input.mediaUrl) throw new Error('Instagram publishing requires an image or Reel video.');
  const file = input.mediaUrl.toLowerCase();
  const isImage = /\.(jpg|jpeg|png|webp)$/.test(file);
  const isVideo = /\.(mp4|mov)$/.test(file);
  if (!isImage && !isVideo) throw new Error('Instagram supports image posts and Reel videos here. Audio-only files are not supported.');
  const accountId = String(connection.metadata?.instagramAccountId || connection.provider_account_id);
  const signedUrl = await createPrivateMediaUrl(input.mediaUrl);
  const fields: Record<string, string> = { caption: input.caption, access_token: connection.accessToken };
  if (isImage) fields.image_url = signedUrl;
  else { fields.media_type = 'REELS'; fields.video_url = signedUrl; }
  const container = await graphPost(accountId + '/media', fields);
  const containerId = container.id!;
  let ready = false;
  for (let attempt = 0; attempt < 12; attempt++) {
    const statusUrl = new URL('https://graph.facebook.com/v27.0/' + containerId);
    statusUrl.searchParams.set('fields', 'status_code');
    statusUrl.searchParams.set('access_token', connection.accessToken);
    const statusResponse = await fetch(statusUrl, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    const status = await statusResponse.json() as { status_code?: string; error?: { message?: string } };
    if (!statusResponse.ok || status.error) throw new Error(status.error?.message || 'Instagram media processing failed.');
    if (status.status_code === 'FINISHED') { ready = true; break; }
    if (status.status_code === 'ERROR' || status.status_code === 'EXPIRED') throw new Error('Instagram could not process this media. Check its format and dimensions.');
    await new Promise(resolve => setTimeout(resolve, 2500));
  }
  if (!ready) throw new Error('Instagram is still processing this media. Try again later.');
  const published = await graphPost(accountId + '/media_publish', { creation_id: containerId, access_token: connection.accessToken });
  return published.id!;
}

export async function POST(req: Request) {
  if (!sameOrigin(req) || !await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const promotionId = typeof body.promotionId === 'string' ? body.promotionId : '';
  const provider = body.provider as PublishProvider;
  if (!promotionId || promotionId.length > 80 || !['facebook', 'instagram', 'youtube', 'tiktok'].includes(provider) || body.approve !== true) {
    return NextResponse.json({ error: 'A valid campaign, channel and explicit publishing approval are required.' }, { status: 400 });
  }
  if (provider !== 'facebook' && provider !== 'instagram') {
    return NextResponse.json({ error: 'This channel adapter is not ready yet. No content was sent.' }, { status: 501 });
  }

  const promotions = await listPromotions();
  const promotion = promotions.find(item => item.id === promotionId);
  if (!promotion) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  if (!promotion.targets.includes(provider)) return NextResponse.json({ error: 'This channel was not selected for the campaign.' }, { status: 400 });
  if (await hasRecentPublishAttempt(promotion.id, provider)) return NextResponse.json({ error: 'A recent publish attempt already exists for this campaign and channel. Check publishing history before retrying.' }, { status: 409 });
  const connection = await getConnection(provider);
  if (!connection) return NextResponse.json({ error: 'Connect this channel before publishing.' }, { status: 409 });
  if (connection.token_expires_at && Date.parse(connection.token_expires_at) <= Date.now()) {
    return NextResponse.json({ error: 'This account authorisation has expired. Reconnect it before publishing.' }, { status: 409 });
  }

  let job;
  try { job = await createPublishJob(promotion.id, provider); }
  catch { return NextResponse.json({ error: 'Could not create a publishing history record. Nothing was sent.' }, { status: 503 }); }

  let externalPostId: string;
  try {
    const input = { title: promotion.title, caption: promotion.caption, kind: promotion.kind, mediaUrl: promotion.mediaUrl };
    externalPostId = provider === 'facebook'
      ? await publishFacebook(input, connection)
      : await publishInstagram({ caption: promotion.caption, mediaUrl: promotion.mediaUrl }, connection);
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 240) : 'The publishing request failed.';
    await finishPublishJob(job.id, { status: 'failed', errorCode: 'provider_publish_failed', errorMessage: message }).catch(() => undefined);
    return NextResponse.json({ error: message, status: 'failed', jobId: job.id }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    await finishPublishJob(job.id, { status: 'published', externalPostId });
    return NextResponse.json({ ok: true, status: 'published', provider, externalPostId }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ ok: true, status: 'published', provider, externalPostId, historyWarning: 'The platform accepted the post, but publishing history could not be updated. Do not republish; refresh the channel and history before retrying.' }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
