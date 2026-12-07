import { NextResponse } from 'next/server';
import { adminConfigured, isAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const has = (...names: string[]) => names.every((name) => Boolean(process.env[name]));
  const checks = [
    { id: 'admin', label: 'Owner administrator login', ready: adminConfigured(), detail: 'Required to access this private workspace.' },
    { id: 'storage', label: 'Supabase private storage', ready: has('SUPABASE_URL', 'SUPABASE_SECRET_KEY'), detail: 'Required for campaign records and private media.' },
    { id: 'token-encryption', label: 'Social token encryption', ready: /^[a-fA-F0-9]{64}$/.test(process.env.SOCIAL_TOKEN_ENCRYPTION_KEY || ''), detail: 'A 32-byte encryption key is required before account tokens can be stored.' },
    { id: 'meta', label: 'Meta OAuth credentials', ready: has('META_APP_ID', 'META_APP_SECRET'), detail: 'Facebook Pages and Instagram account authorisation.' },
    { id: 'youtube', label: 'Google OAuth credentials', ready: has('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'), detail: 'YouTube channel authorisation.' },
    { id: 'tiktok', label: 'TikTok OAuth credentials', ready: has('TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'), detail: 'TikTok account authorisation.' },
    { id: 'public-url', label: 'Public callback URL', ready: Boolean(process.env.APP_PUBLIC_URL), detail: 'Must match the HTTPS URL registered with each provider.' },
    { id: 'ai-provider', label: 'AI copy assistant', ready: has('GEMINI_API_KEY') || has('GROQ_API_KEY'), detail: 'Gemini is tried first; Groq is the fallback when configured.' },
  ];

  return NextResponse.json({
    checks,
    publishing: { adaptersImplemented: true, scheduledWorkerImplemented: true, platforms: { facebook: true, instagram: true, youtube: true, tiktok: true }, detail: 'Facebook Page text/photo/video, Instagram image/Reel, YouTube video upload and TikTok direct video publishing adapters are implemented. Live delivery still depends on valid tokens, platform permissions and TikTok app audit. Facebook, Instagram and YouTube scheduled campaigns are processed by a protected GitHub Actions cron every five minutes after CRON_SECRET and repository secrets are configured. TikTok remains manual because privacy and interaction settings require creator approval.' },
    checkedAt: new Date().toISOString(),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
