import 'server-only';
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
type PromotionRow = {
  id: string; title: string; caption: string; kind: Promotion['kind']; media_url: string;
  targets: string[]; scheduled_for: string | null; status: Promotion['status']; created_at: string;
};
function config() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Persistent Supabase storage is not configured.');
  return { url, key };
}
function headers(key: string, extra: Record<string,string> = {}) {
  return { apikey: key, 'Content-Type': 'application/json', ...extra };
}
function mapRow(row: PromotionRow): Promotion {
  return { id: row.id, title: row.title, caption: row.caption, kind: row.kind, mediaUrl: row.media_url, targets: row.targets || [], scheduledFor: row.scheduled_for || '', status: row.status, createdAt: row.created_at };
}
export async function listPromotions(): Promise<Promotion[]> {
  const {url,key}=config();
  const response=await fetch(url+'/rest/v1/social_promotions?select=*&order=created_at.desc',{headers:headers(key),cache:'no-store'});
  if(!response.ok) throw new Error('Could not read the promotion queue.');
  const rows=await response.json() as PromotionRow[];
  return rows.map(mapRow);
}
export async function savePromotion(input: Omit<Promotion, 'id' | 'createdAt'>): Promise<Promotion> {
  const {url,key}=config();
  const row={title:input.title,caption:input.caption,kind:input.kind,media_url:input.mediaUrl,targets:input.targets,scheduled_for:input.scheduledFor||null,status:input.status};
  const response=await fetch(url+'/rest/v1/social_promotions?select=*',{method:'POST',headers:headers(key,{Prefer:'return=representation'}),body:JSON.stringify(row),cache:'no-store'});
  if(!response.ok) throw new Error('Could not save the promotion.');
  const rows=await response.json() as PromotionRow[];
  if(!rows[0]) throw new Error('Promotion save returned no record.');
  return mapRow(rows[0]);
}
export async function updatePromotion(id: string, input: Omit<Promotion, 'id' | 'createdAt'>): Promise<Promotion> {
  const {url,key}=config();
  const row={title:input.title,caption:input.caption,kind:input.kind,media_url:input.mediaUrl,targets:input.targets,scheduled_for:input.scheduledFor||null,status:input.status};
  const response=await fetch(url+'/rest/v1/social_promotions?id=eq.'+encodeURIComponent(id)+'&select=*',{method:'PATCH',headers:headers(key,{Prefer:'return=representation'}),body:JSON.stringify(row),cache:'no-store'});
  if(!response.ok) throw new Error('Could not update the promotion.');
  const rows=await response.json() as PromotionRow[];
  if(!rows[0]) throw new Error('Promotion was not found.');
  return mapRow(rows[0]);
}
export async function deletePromotion(id: string) {
  const {url,key}=config();
  const response=await fetch(url+'/rest/v1/social_promotions?id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:headers(key,{Prefer:'return=representation'}),cache:'no-store'});
  if(!response.ok) throw new Error('Could not delete the promotion.');
  const rows=await response.json() as Array<{id:string}>;
  return rows.length>0;
}
