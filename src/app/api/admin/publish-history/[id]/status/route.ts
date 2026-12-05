import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { getConnection } from '@/lib/social-connections';
import { getTikTokAccessToken } from '@/lib/tiktok';
import { finishPublishJob, getPublishJob } from '@/lib/publish-jobs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!id || id.length > 80) return NextResponse.json({ error: 'Invalid publishing job ID.' }, { status: 400 });
  try {
    const job = await getPublishJob(id);
    if (!job) return NextResponse.json({ error: 'Publishing job not found.' }, { status: 404 });
    if (job.provider !== 'tiktok' || job.status !== 'publishing' || !job.external_post_id) {
      return NextResponse.json({ status: job.status, job }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const connection = await getConnection('tiktok');
    if (!connection) return NextResponse.json({ error: 'TikTok account is disconnected.' }, { status: 409 });
    const token = await getTikTokAccessToken(connection);
    const response = await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ publish_id: job.external_post_id }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json() as {
      data?: { status?: string; fail_reason?: string; publicaly_available_post_id?: string[] };
      error?: { code?: string; message?: string };
    };
    if (!response.ok || result.error?.code && result.error.code !== 'ok') {
      return NextResponse.json({ error: result.error?.message || 'TikTok status check failed.' }, { status: 502 });
    }
    const status = result.data?.status || 'PROCESSING_UPLOAD';
    if (status === 'PUBLISH_COMPLETE') {
      const externalPostId = result.data?.publicaly_available_post_id?.[0] || job.external_post_id;
      await finishPublishJob(job.id, { status: 'published', externalPostId });
      return NextResponse.json({ status: 'published', externalPostId }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (status === 'FAILED') {
      const message = (result.data?.fail_reason || 'TikTok could not publish this video.').slice(0, 240);
      await finishPublishJob(job.id, { status: 'failed', errorCode: 'tiktok_publish_failed', errorMessage: message });
      return NextResponse.json({ status: 'failed', error: message }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json({ status: 'publishing', providerStatus: status }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not check publishing status.' }, { status: 503 });
  }
}
