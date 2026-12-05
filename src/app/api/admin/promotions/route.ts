import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '@/lib/auth';
import { deletePromotion, listPromotions, savePromotion, updatePromotion } from '@/lib/promotions';
import { safeUrl } from '@/lib/content';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const channels = ['facebook', 'instagram', 'youtube', 'tiktok'] as const;
export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try { return NextResponse.json({ posts: await listPromotions(), connectedChannels: [] }, { headers: { 'Cache-Control': 'no-store' } }); }
  catch { return NextResponse.json({ error: 'Promotion storage is unavailable.' }, { status: 503 }); }
}
export async function POST(req: Request) {
  if (!sameOrigin(req) || !await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const text = (value: unknown, max: number) => typeof value === 'string' && value.length <= max;
  const targets = body.targets;
  const mediaUrl = body.mediaUrl;
  const validMedia = mediaUrl === '' || (typeof mediaUrl === 'string' && ((mediaUrl.startsWith('storage://artist-promotion-private/') && /^[a-zA-Z0-9._/-]+$/.test(mediaUrl.slice('storage://'.length)) && !mediaUrl.includes('..')) || ((mediaUrl.startsWith('/uploads/') || mediaUrl.startsWith('/images/')) && !mediaUrl.includes('..')) || safeUrl(mediaUrl)));
  if (typeof body.title !== 'string' || !text(body.title, 160) || !body.title.trim() || typeof body.caption !== 'string' || !text(body.caption, 4000) || !body.caption.trim() || !['music','video','photo','announcement'].includes(String(body.kind)) || !validMedia || !Array.isArray(targets) || targets.length > 4 || !targets.every(item => channels.includes(item as typeof channels[number])) || !['draft','scheduled'].includes(String(body.status)) || typeof body.scheduledFor !== 'string' || !text(body.scheduledFor, 40) || (body.status === 'scheduled' && (!body.scheduledFor || !Number.isFinite(Date.parse(body.scheduledFor)) || Date.parse(body.scheduledFor) < Date.now()))) {
    return NextResponse.json({ error: 'Check the title, caption, media, channels and schedule date.' }, { status: 400 });
  }
  try {
    const post = await savePromotion({ title: body.title.trim(), caption: body.caption.trim(), kind: body.kind as 'music'|'video'|'photo'|'announcement', mediaUrl: mediaUrl as string, targets: targets as string[], scheduledFor: body.scheduledFor as string, status: body.status as 'draft'|'scheduled' });
    return NextResponse.json({ ok: true, post });
  } catch { return NextResponse.json({ error: 'Could not save. Check persistent storage.' }, { status: 503 }); }
}
export async function PUT(req: Request) {
  if (!sameOrigin(req) || !await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  const text = (value: unknown, max: number) => typeof value === 'string' && value.length <= max;
  const channels = ['facebook', 'instagram', 'youtube', 'tiktok'] as const;
  const targets = body.targets;
  const mediaUrl = body.mediaUrl;
  const validMedia = mediaUrl === '' || (typeof mediaUrl === 'string' && ((mediaUrl.startsWith('storage://artist-promotion-private/') && /^[a-zA-Z0-9._/-]+$/.test(mediaUrl.slice('storage://'.length)) && !mediaUrl.includes('..')) || ((mediaUrl.startsWith('/uploads/') || mediaUrl.startsWith('/images/')) && !mediaUrl.includes('..')) || safeUrl(mediaUrl)));
  if (typeof body.id !== 'string' || !body.id || body.id.length > 80 || typeof body.title !== 'string' || !text(body.title, 160) || !body.title.trim() || typeof body.caption !== 'string' || !text(body.caption, 4000) || !body.caption.trim() || !['music','video','photo','announcement'].includes(String(body.kind)) || !validMedia || !Array.isArray(targets) || targets.length > 4 || !targets.every(item => channels.includes(item as typeof channels[number])) || !['draft','scheduled'].includes(String(body.status)) || typeof body.scheduledFor !== 'string' || !text(body.scheduledFor, 40) || (body.status === 'scheduled' && (!body.scheduledFor || !Number.isFinite(Date.parse(body.scheduledFor)) || Date.parse(body.scheduledFor) < Date.now()))) {
    return NextResponse.json({ error: 'Check the post ID, title, caption, media, channels and schedule date.' }, { status: 400 });
  }
  try {
    const post = await updatePromotion(body.id, { title: body.title.trim(), caption: body.caption.trim(), kind: body.kind as 'music'|'video'|'photo'|'announcement', mediaUrl: mediaUrl as string, targets: targets as string[], scheduledFor: body.scheduledFor as string, status: body.status as 'draft'|'scheduled' });
    return NextResponse.json({ ok: true, post });
  } catch { return NextResponse.json({ error: 'Could not update. Check persistent storage.' }, { status: 503 }); }
}
export async function DELETE(req: Request) {
  if (!sameOrigin(req) || !await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id');
  if (!id || id.length > 80) return NextResponse.json({ error: 'A valid post ID is required.' }, { status: 400 });
  try { const removed = await deletePromotion(id); return NextResponse.json({ ok: removed }); }
  catch { return NextResponse.json({ error: 'Could not update promotion storage.' }, { status: 503 }); }
}
