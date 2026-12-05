import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { getConnection } from '@/lib/social-connections';
import { getTikTokAccessToken, getTikTokCreatorInfo } from '@/lib/tiktok';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const connection = await getConnection('tiktok');
    if (!connection) return NextResponse.json({ error: 'Connect a TikTok account first.' }, { status: 409 });
    const accessToken = await getTikTokAccessToken(connection);
    const creator = await getTikTokCreatorInfo(accessToken);
    return NextResponse.json({
      creatorNickname: creator.creator_nickname,
      creatorUsername: creator.creator_username,
      privacyOptions: creator.privacy_level_options || [],
      commentsDisabledByCreator: creator.comment_disabled,
      duetDisabledByCreator: creator.duet_disabled,
      stitchDisabledByCreator: creator.stitch_disabled,
      maxVideoDurationSeconds: creator.max_video_post_duration_sec,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'TikTok creator settings are unavailable.' }, { status: 502 });
  }
}
