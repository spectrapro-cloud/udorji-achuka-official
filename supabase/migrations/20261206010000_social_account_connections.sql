create table if not exists public.social_account_connections (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('facebook','instagram','youtube','tiktok')),
  provider_account_id text not null,
  account_name text not null default '',
  access_token_encrypted text not null,
  refresh_token_encrypted text,
  token_expires_at timestamptz,
  scopes text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(provider, provider_account_id)
);
create table if not exists public.social_publish_jobs (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid references public.social_promotions(id) on delete set null,
  provider text not null check (provider in ('facebook','instagram','youtube','tiktok')),
  status text not null default 'queued' check (status in ('queued','publishing','published','failed','cancelled')),
  scheduled_for timestamptz,
  published_at timestamptz,
  external_post_id text,
  error_code text,
  error_message text,
  attempts integer not null default 0 check (attempts between 0 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists social_publish_jobs_due_idx on public.social_publish_jobs(status, scheduled_for);
create index if not exists social_publish_jobs_promotion_idx on public.social_publish_jobs(promotion_id);
alter table public.social_account_connections enable row level security;
alter table public.social_publish_jobs enable row level security;
revoke all on public.social_account_connections from anon, authenticated;
revoke all on public.social_publish_jobs from anon, authenticated;
