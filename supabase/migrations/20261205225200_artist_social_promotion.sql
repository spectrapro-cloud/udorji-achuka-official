-- Artist social promotion queue and private media bucket.
-- Applied to the udorji-achuka-official Supabase project.
create table if not exists public.social_promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  caption text not null check (char_length(caption) between 1 and 4000),
  kind text not null check (kind in ('music','video','photo','announcement')),
  media_url text not null default '',
  targets text[] not null default '{}',
  scheduled_for timestamptz,
  status text not null check (status in ('draft','scheduled')),
  created_at timestamptz not null default now()
);
alter table public.social_promotions enable row level security;
revoke all on table public.social_promotions from anon, authenticated;
grant select, insert, update, delete on table public.social_promotions to service_role;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values (
  'artist-promotion-private',
  'artist-promotion-private',
  false,
  104857600,
  array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/wav','audio/ogg','video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update
set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
