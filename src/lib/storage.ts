import 'server-only';
import path from 'node:path';

/** Resolve the shared directory for mutable application data. */
export function getDataDir() {
  return path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'data'));
}

/** Never report production writes as successful without an explicitly configured volume. */
export function assertPersistentStorageConfigured() {
  if (process.env.NODE_ENV === 'production' && !process.env.DATA_DIR?.trim()) {
    throw new Error('DATA_DIR must point to a persistent writable volume before accepting writes.');
  }
}