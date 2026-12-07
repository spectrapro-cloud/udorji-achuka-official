import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/auth';
import { listPromotions } from '@/lib/promotions';
import { getConnection, saveConnection } from '@/lib/social-connections';
import { getTikTokAccessToken, getTikTokCreatorInfo } from '@/lib/tiktok';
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

async function googleAccessToken(connection: NonNullable<Awaited<ReturnType<typeof getConnection>>>) {
  if (!connection.token_expires_at || Date.parse(connection.token_expires_at) > Date.now() + 120000) return connection.accessToken;
  if (!connection.refreshToken || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new Error('YouTube authorisation expired. Reconnect the channel before publishing.');
  }
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, refresh_token: connection.refreshToken, grant_type: 'refresh_token' }),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json() as { access_token?: string; expires_in?: number };
  if (!response.ok || !data.access_token) throw new Error('Could not refresh YouTube authorisation. Reconnect the channel.');
  await saveConnection({
    provider: 'youtube',
    accountId: connection.provider_account_id,
    accountName: connection.account_name,
    accessToken: data.access_token,
    refreshToken: connection.refreshToken,
    expiresIn: Number(data.expires_in) || 3600,
    scopes: connection.scopes || [],
    metadata: connection.metadata || {},
  });
  return data.access_token;
}

async function publishYoutube(input: { title: string; caption: string; kind: string; mediaUrl: string }, connection: NonNullable<Awaited<ReturnType<typeof getConnection>>>) {
  if (!/\.(mp4|mov|webm)$/.test(input.mediaUrl.toLowerCase())) {
    throw new Error('YouTube publishing requires a video file. Audio-only releases need a music-video or artwork video first.');
  }
  const signedUrl = await createPrivateMediaUrl(input.mediaUrl);
  const mediaResponse = await fetch(signedUrl, { cache: 'no-store', signal: AbortSignal.timeout(45000) });
  if (!mediaResponse.ok) throw new Error('Could not retrieve the private video for YouTube upload.');
  const contentLength = Number(mediaResponse.headers.get('content-length') || 0);
  if (contentLength > 100 * 1024 * 1024) throw new Error('This server-side upload currently supports videos up to 100 MB.');
  const media = Buffer.from(await mediaResponse.arrayBuffer());
  if (!media.length || media.length > 100 * 1024 * 1024) throw new Error('The video is empty or exceeds the current 100 MB publishing limit.');
  const contentType = input.mediaUrl.toLowerCase().endsWith('.webm') ? 'video/webm' : input.mediaUrl.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4';
  const token = await googleAccessToken(connection);
  const init = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status&notifySubscribers=false', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(media.length),
      'X-Upload-Content-Type': contentType,
    },
    body: JSON.stringify({
      snippet: { title: input.title.slice(0, 100), description: input.caption, categoryId: input.kind === 'music' ? '10' : '22' },
      status: { privacyStatus: 'public', selfDeclaredMadeForKids: false },
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
  });
  const uploadUrl = init.headers.get('location');
  if (!init.ok || !uploadUrl) throw new Error('YouTube could not initialise this video upload. Check channel permissions and API access.');
  const uploaded = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': contentType, 'Content-Length': String(media.length) },
    body: media,
    cache: 'no-store',
    signal: AbortSignal.timeout(120000),
  });
  const result = await uploaded.json() as { id?: string; error?: { message?: string } };
  if (!uploaded.ok || !result.id) throw new Error(result.error?.message || 'YouTube video upload failed.');
  return result.id;
}

function mp4DurationSeconds(media: Buffer): number | null {
  const marker = media.indexOf(Buffer.from('mvhd'));
  if (marker < 4) return null;
  const boxStart = marker - 4;
  const version = media[boxStart + 8];
  try {
    if (version === 1) {
      const timescale = media.readUInt32BE(boxStart + 28);
      const duration = Number(media.readBigUInt64BE(boxStart + 32));
      return timescale > 0 ? duration / timescale : null;
    }
    const timescale = media.readUInt32BE(boxStart + 20);
    const duration = media.readUInt32BE(boxStart + 24);
    return timescale > 0 ? duration / timescale : null;
  } catch { return null; }
}

async function publishTikTok(input: { caption: string; mediaUrl: string }, connection: NonNullable<Awaited<ReturnType<typeof getConnection>>>, options: { privacyLevel: string; allowComments: boolean; allowDuet: boolean; allowStitch: boolean }) {
  if (!/\.(mp4|mov)$/.test(input.mediaUrl.toLowerCase())) throw new Error('TikTok direct posting currently requires an MP4 or MOV video.');
  const token = await getTikTokAccessToken(connection);
  const creator = await getTikTokCreatorInfo(token);
  if (!creator.privacy_level_options?.includes(options.privacyLevel)) {
    throw new Error('Choose a TikTok privacy level from the current options shown for this creator account.');
  }
  const signedUrl = await createPrivateMediaUrl(input.mediaUrl);
  const mediaResponse = await fetch(signedUrl, { cache: 'no-store', signal: AbortSignal.timeout(45000) });
  if (!mediaResponse.ok) throw new Error('Could not retrieve the private video for TikTok upload.');
  const media = Buffer.from(await mediaResponse.arrayBuffer());
  if (!media.length || media.length > 100 * 1024 * 1024) throw new Error('TikTok publishing currently supports videos up to 100 MB.');
  const duration = mp4DurationSeconds(media);
  if (!duration) throw new Error('Could not verify this MP4 video duration. Re-export it as a standard MP4 and upload again.');
  if (creator.max_video_post_duration_sec && duration > creator.max_video_post_duration_sec) {
    throw new Error('This video exceeds the TikTok creator account duration limit of ' + creator.max_video_post_duration_sec + ' seconds.');
  }
  const contentType = input.mediaUrl.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4';
  const chunkSize = media.length < 5 * 1024 * 1024 ? media.length : Math.min(64 * 1024 * 1024, media.length);
  const totalChunks = Math.ceil(media.length / chunkSize);
  const init = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({
      post_info: {
        title: input.caption.slice(0, 2200),
        privacy_level: options.privacyLevel,
        disable_comment: !options.allowComments || creator.comment_disabled,
        disable_duet: !options.allowDuet || creator.duet_disabled,
        disable_stitch: !options.allowStitch || creator.stitch_disabled,
        video_cover_timestamp_ms: 1000,
      },
      source_info: { source: 'FILE_UPLOAD', video_size: media.length, chunk_size: chunkSize, total_chunk_count: totalChunks },
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
  });
  const initData = await init.json() as { data?: { publish_id?: string; upload_url?: string }; error?: { code?: string; message?: string } };
  if (!init.ok || initData.error?.code && initData.error.code !== 'ok' || !initData.data?.publish_id || !initData.data.upload_url) {
    throw new Error(initData.error?.message || 'TikTok could not initialise the direct post.');
  }
  const uploadHost = new URL(initData.data.upload_url).hostname;
  if (uploadHost !== 'open-upload.tiktokapis.com') throw new Error('TikTok returned an unexpected upload destination.');
  for (let start = 0; start < media.length; start += chunkSize) {
    const end = Math.min(start + chunkSize, media.length) - 1;
    const chunk = media.subarray(start, end + 1);
    const uploaded = await fetch(initData.data.upload_url, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(chunk.length),
        'Content-Range': 'bytes ' + start + '-' + end + '/' + media.length,
      },
      body: chunk,
      cache: 'no-store',
      signal: AbortSignal.timeout(90000),
    });
    if (uploaded.status !== 201 && uploaded.status !== 206) throw new Error('TikTok rejected a video upload chunk. No successful publish confirmation was received.');
  }
  let completed = false;
  for (let attempt = 0; attempt < 10; attempt++) {
    const statusResponse = await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ publish_id: initData.data.publish_id }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    const statusData = await statusResponse.json() as { data?: { status?: string; fail_reason?: string }; error?: { code?: string; message?: string } };
    if (!statusResponse.ok || statusData.error?.code && statusData.error.code !== 'ok') throw new Error(statusData.error?.message || 'TikTok publishing status could not be checked.');
    if (statusData.data?.status === 'PUBLISH_COMPLETE') { completed = true; break; }
    if (statusData.data?.status === 'FAILED') throw new Error('TikTok could not publish this video: ' + (statusData.data.fail_reason || 'provider rejected the upload.'));
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  return { publishId: initData.data.publish_id, completed };
}

async function publishInstagram(input: { caption: string; mediaUrl: string }, connection: NonNullable<Awaited<ReturnType<typeof getConnection>>>) {
  if (!input.mediaUrl) throw new Error('Instagram publishing requires an image or Reel video.');
  const file = input.mediaUrl.toLowerCase();
  const isImage = /\.(jpg|jpeg)$/.test(file);
  const isVideo = /\.(mp4|mov)$/.test(file);
  if (!isImage && !isVideo) throw new Error('Instagram image publishing requires JPEG; Reel publishing accepts MP4 or MOV video. Convert PNG/WebP images to JPEG first.');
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
  const expected=process.env.CRON_SECRET||'';
  const authorization=req.headers.get('authorization')||'';
  const supplied=authorization.startsWith('Bearer ')?authorization.slice(7):'';
  const cronAuthorized=Boolean(expected&&supplied&&expected.length===supplied.length&&timingSafeEqual(Buffer.from(expected),Buffer.from(supplied)));
  if (!cronAuthorized && (!sameOrigin(req) || !await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const promotionId = typeof body.promotionId === 'string' ? body.promotionId : '';
  const provider = body.provider as PublishProvider;
  const privacyLevel = typeof body.privacyLevel === 'string' ? body.privacyLevel : '';
  const allowComments = body.allowComments === true;
  const allowDuet = body.allowDuet === true;
  const allowStitch = body.allowStitch === true;
  if (!promotionId || promotionId.length > 80 || !['facebook', 'instagram', 'youtube', 'tiktok'].includes(provider) || body.approve !== true) {
    return NextResponse.json({ error: 'A valid campaign, channel and explicit publishing approval are required.' }, { status: 400 });
  }
  if (provider === 'tiktok' && !privacyLevel) return NextResponse.json({ error: 'Select a TikTok privacy level before publishing.' }, { status: 400 });
  if (provider !== 'facebook' && provider !== 'instagram' && provider !== 'youtube' && provider !== 'tiktok') {
    return NextResponse.json({ error: 'This channel adapter is not ready yet. No content was sent.' }, { status: 501 });
  }

  const promotions = await listPromotions();
  const promotion = promotions.find(item => item.id === promotionId);
  if (!promotion) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
  if (!promotion.targets.includes(provider)) return NextResponse.json({ error: 'This channel was not selected for the campaign.' }, { status: 400 });
  if (await hasRecentPublishAttempt(promotion.id, provider)) return NextResponse.json({ error: 'A recent publish attempt already exists for this campaign and channel. Check publishing history before retrying.' }, { status: 409 });
  const connection = await getConnection(provider);
  if (!connection) return NextResponse.json({ error: 'Connect this channel before publishing.' }, { status: 409 });
  if ((provider === 'facebook' || provider === 'instagram') && connection.token_expires_at && Date.parse(connection.token_expires_at) <= Date.now()) {
    return NextResponse.json({ error: 'This account authorisation has expired. Reconnect it before publishing.' }, { status: 409 });
  }

  let job;
  try { job = await createPublishJob(promotion.id, provider); }
  catch { return NextResponse.json({ error: 'Could not create a publishing history record. Nothing was sent.' }, { status: 503 }); }

  let externalPostId: string;
  let stillProcessing = false;
  try {
    const input = { title: promotion.title, caption: promotion.caption, kind: promotion.kind, mediaUrl: promotion.mediaUrl };
    if (provider === 'tiktok') {
      const result = await publishTikTok(
        { caption: promotion.caption, mediaUrl: promotion.mediaUrl },
        connection,
        { privacyLevel, allowComments, allowDuet, allowStitch },
      );
      externalPostId = result.publishId;
      stillProcessing = !result.completed;
    } else if (provider === 'facebook') {
      externalPostId = await publishFacebook(input, connection);
    } else if (provider === 'instagram') {
      externalPostId = await publishInstagram({ caption: promotion.caption, mediaUrl: promotion.mediaUrl }, connection);
    } else {
      externalPostId = await publishYoutube(input, connection);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 240) : 'The publishing request failed.';
    await finishPublishJob(job.id, { status: 'failed', errorCode: 'provider_publish_failed', errorMessage: message }).catch(() => undefined);
    return NextResponse.json({ error: message, status: 'failed', jobId: job.id }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }

  if (stillProcessing) {
    await finishPublishJob(job.id, { status: 'publishing', externalPostId });
    return NextResponse.json({ ok: true, status: 'processing', provider, publishId: externalPostId }, { status: 202, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    await finishPublishJob(job.id, { status: 'published', externalPostId });
    return NextResponse.json({ ok: true, status: 'published', provider, externalPostId }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ ok: true, status: 'published', provider, externalPostId, historyWarning: 'The platform accepted the post, but publishing history could not be updated. Do not republish; refresh the channel and history before retrying.' }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
