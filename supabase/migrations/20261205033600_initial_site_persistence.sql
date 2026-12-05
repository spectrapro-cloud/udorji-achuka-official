-- Initial persistent storage for Udorji Achuka Official.
-- Booking enquiries are private and accessed only by trusted server code.
create table if not exists public.booking_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  phone text not null check (char_length(phone) between 1 and 50),
  event_type text not null check (char_length(event_type) <= 80),
  event_date date not null,
  location text not null check (char_length(location) <= 180),
  message text not null check (char_length(message) between 10 and 3000),
  status text not null default 'new' check (status in ('new', 'read')),
  created_at timestamptz not null default now()
);

create index if not exists booking_enquiries_created_at_idx
  on public.booking_enquiries (created_at desc);

alter table public.booking_enquiries enable row level security;
revoke all on table public.booking_enquiries from anon, authenticated;
grant all on table public.booking_enquiries to service_role;

-- Public read-only media delivery; all writes remain server-side after admin auth.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  26214400,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'audio/ogg'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
