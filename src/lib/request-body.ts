import 'server-only';
import { Buffer } from 'node:buffer';

async function readBytes(req: Request, maxBytes: number): Promise<{ bytes: Buffer } | { tooLarge: true }> {
  if (!req.body) return { bytes: Buffer.alloc(0) };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { tooLarge: true };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return { bytes: Buffer.concat(chunks) };
}

export async function readJsonLimited(req: Request, maxBytes: number): Promise<{ ok: true; value: unknown } | { ok: false; tooLarge: boolean }> {
  const result = await readBytes(req, maxBytes);
  if ('tooLarge' in result) return { ok: false, tooLarge: true };
  try {
    return { ok: true, value: JSON.parse(result.bytes.toString('utf8')) as unknown };
  } catch {
    return { ok: false, tooLarge: false };
  }
}

export async function readFormDataLimited(req: Request, maxBytes: number): Promise<{ ok: true; value: FormData } | { ok: false; tooLarge: boolean }> {
  const result = await readBytes(req, maxBytes);
  if ('tooLarge' in result) return { ok: false, tooLarge: true };
  try {
    const headers = new Headers(req.headers);
    headers.delete('content-length');
    headers.delete('transfer-encoding');
    const replay = new Request(req.url, { method: 'POST', headers, body: result.bytes });
    return { ok: true, value: await replay.formData() };
  } catch {
    return { ok: false, tooLarge: false };
  }
}
