import 'server-only';
import { getConnection, saveConnection } from '@/lib/social-connections';

export type TikTokCreatorInfo = {
  creator_nickname: string;
  creator_username: string;
  privacy_level_options: string[];
  comment_disabled: boolean;
  duet_disabled: boolean;
  stitch_disabled: boolean;
  max_video_post_duration_sec: number;
};

export async function getTikTokAccessToken(connection: NonNullable<Awaited<ReturnType<typeof getConnection>>>) {
  if (!connection.token_expires_at || Date.parse(connection.token_expires_at) > Date.now() + 5 * 60 * 1000) return connection.accessToken;
  if (!connection.refreshToken || !process.env.TIKTOK_CLIENT_KEY || !process.env.TIKTOK_CLIENT_SECRET) {
    throw new Error('TikTok authorisation expired. Reconnect the account before publishing.');
  }
  const response = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Cache-Control': 'no-cache' },
    body: new URLSearchParams({
      client_key: process.env.TIKTOK_CLIENT_KEY,
      client_secret: process.env.TIKTOK_CLIENT_SECRET,
      grant_type: 'refresh_token',
      refresh_token: connection.refreshToken,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json() as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string };
  if (!response.ok || !data.access_token || !data.refresh_token) throw new Error('Could not refresh TikTok authorisation. Reconnect the account.');
  await saveConnection({
    provider: 'tiktok',
    accountId: connection.provider_account_id,
    accountName: connection.account_name,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: Number(data.expires_in) || 7200,
    scopes: data.scope ? data.scope.split(',').filter(Boolean) : connection.scopes || [],
    metadata: connection.metadata || {},
  });
  return data.access_token;
}

export async function getTikTokCreatorInfo(accessToken: string): Promise<TikTokCreatorInfo> {
  const response = await fetch('https://open.tiktokapis.com/v2/post/publish/creator_info/query/', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({}),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json() as { data?: TikTokCreatorInfo; error?: { code?: string; message?: string } };
  if (!response.ok || result.error?.code && result.error.code !== 'ok' || !result.data) {
    throw new Error(result.error?.message || 'TikTok creator permissions could not be loaded.');
  }
  return result.data;
}
