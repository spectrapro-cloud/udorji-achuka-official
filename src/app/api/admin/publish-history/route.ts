import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { listPublishJobs } from '@/lib/publish-jobs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json({ jobs: await listPublishJobs(75) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Publishing history is unavailable.' }, { status: 503 });
  }
}
