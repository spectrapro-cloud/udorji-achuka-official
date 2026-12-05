import 'server-only';
import { headers } from 'next/headers';

/**
 * The public origin of the site.
 *
 * NEXT_PUBLIC_SITE_URL wins when it is set, so a launch can pin the canonical
 * domain. Otherwise the value is derived from the incoming request, which keeps
 * canonicals, Open Graph and the sitemap correct on whatever host serves the
 * site. Pass a path (or nothing) to get an absolute URL back.
 */
export async function siteUrl(path = ''): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  const base = configured || (await requestOrigin());
  if (!path) return base;
  return base + (path.startsWith('/') ? path : '/' + path);
}

async function requestOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host = (requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host') ?? 'localhost:3000')
    .split(',')[0]
    .trim();
  const forwardedProto = requestHeaders.get('x-forwarded-proto')?.split(',')[0].trim();
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  const proto = forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : isLocal ? 'http' : 'https';
  return `${proto}://${host}`;
}
