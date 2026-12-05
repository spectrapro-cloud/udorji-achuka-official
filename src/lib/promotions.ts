import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export type Promotion = {
  id: string;
  title: string;
  caption: string;
  kind: 'music' | 'video' | 'photo' | 'announcement';
  mediaUrl: string;
  targets: string[];
  scheduledFor: string;
  status: 'draft' | 'scheduled';
  createdAt: string;
};
const file = path.join(process.cwd(), 'data', 'promotions.json');
let queue = Promise.resolve();
export async function listPromotions(): Promise<Promotion[]> {
  try {
    const value = JSON.parse(await fs.readFile(file, 'utf8'));
    return Array.isArray(value) ? value : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}
export async function savePromotion(input: Omit<Promotion, 'id' | 'createdAt'>): Promise<Promotion> {
  const job = queue.then(async () => {
    const posts = await listPromotions();
    const post: Promotion = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
    posts.unshift(post);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = file + '.' + process.pid + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(posts, null, 2), { mode: 0o600 });
    await fs.rename(tmp, file);
    return post;
  });
  queue = job.then(() => {}, () => {});
  return job;
}
export async function deletePromotion(id: string) {
  const job = queue.then(async () => {
    const posts = await listPromotions();
    const next = posts.filter(post => post.id !== id);
    if (next.length === posts.length) return false;
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = file + '.' + process.pid + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(next, null, 2), { mode: 0o600 });
    await fs.rename(tmp, file);
    return true;
  });
  queue = job.then(() => {}, () => {});
  return job;
}
