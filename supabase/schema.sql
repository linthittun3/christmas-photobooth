-- ============================================================================
--  Christmas Together — Supabase schema, RLS and private storage
--  Run this whole file once in Supabase → SQL Editor → New query.
--  It is safe to re-run: tables, policies and the bucket are idempotent.
-- ============================================================================

-- ----------------------------------------------------------------------------
--  1. Couple allowlist (the only accounts allowed to touch the collection)
-- ----------------------------------------------------------------------------
create table if not exists public.couple_members (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  email        text,
  display_name text,
  created_at   timestamptz not null default now()
);

alter table public.couple_members enable row level security;

-- Table grants: RLS decides which rows a member can see, but the authenticated
-- role still needs explicit SQL privileges on the table. Some projects don't
-- inherit default grants when a table is created from the SQL editor.
grant usage on schema public to authenticated;

revoke all on table public.couple_members from anon, authenticated;
grant select on table public.couple_members to authenticated;

-- A signed-in user may only check their own invite. Adding or removing members
-- is deliberately not possible from the client — use the SQL editor below.
drop policy if exists "members can read their own invite" on public.couple_members;
create policy "members can read their own invite"
  on public.couple_members
  for select
  to authenticated
  using (user_id = auth.uid());

-- Security-definer helper used by every photo and storage policy. It bypasses
-- RLS internally (the function owner is postgres) so policies on other tables
-- don't recurse, and it only ever answers yes/no for the current user.
create or replace function public.is_couple_member()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.couple_members
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_couple_member() from public;
revoke all on function public.is_couple_member() from anon;
grant execute on function public.is_couple_member() to authenticated;

-- ----------------------------------------------------------------------------
--  2. Photo metadata (one row per saved keepsake)
-- ----------------------------------------------------------------------------
create table if not exists public.photos (
  id             uuid primary key default gen_random_uuid(),
  -- Rendered keepsake PNG inside the couple-memories bucket
  -- (photo-strips/{user_id}/{timestamp}-{uuid}.png).
  storage_path   text not null,
  -- Untouched camera captures (original-photos/{user_id}/...jpg), in strip order.
  original_paths text[] not null default '{}',
  photo_type     text not null check (photo_type in ('single', 'strip')),
  frame_id       text,
  frame_name     text,
  filter_id      text,
  filter_name    text,
  caption        text,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at     timestamptz not null default now()
);

create index if not exists photos_created_at_idx on public.photos (created_at desc);
create index if not exists photos_user_id_idx on public.photos (user_id);

alter table public.photos enable row level security;

-- Table grants (RLS still restricts every row to allowlisted couple members).
revoke all on table public.photos from anon, authenticated;
grant select, insert, update, delete on table public.photos to authenticated;

-- Both allowlisted accounts share one collection: any member can read every
-- memory, add their own, and delete memories the couple no longer wants.
drop policy if exists "couple members can read photos" on public.photos;
create policy "couple members can read photos"
  on public.photos
  for select
  to authenticated
  using (public.is_couple_member());

drop policy if exists "couple members can add photos" on public.photos;
create policy "couple members can add photos"
  on public.photos
  for insert
  to authenticated
  with check (public.is_couple_member() and user_id = auth.uid());

drop policy if exists "couple members can update photos" on public.photos;
create policy "couple members can update photos"
  on public.photos
  for update
  to authenticated
  using (public.is_couple_member())
  with check (public.is_couple_member());

drop policy if exists "couple members can delete photos" on public.photos;
create policy "couple members can delete photos"
  on public.photos
  for delete
  to authenticated
  using (public.is_couple_member());

-- ----------------------------------------------------------------------------
--  3. Private storage bucket: couple-memories
--     couple-memories/
--       original-photos/{user_id}/{timestamp}-{uuid}.jpg
--       photo-strips/{user_id}/{timestamp}-{uuid}.png
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'couple-memories',
  'couple-memories',
  false,                                             -- private: never publicly readable
  33554432,                                          -- 32 MB per file (a full-resolution strip PNG can be large)
  array['image/jpeg', 'image/png']
)
on conflict (id) do update
  set public             = false,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Only allowlisted members can list / download (signed URLs included).
drop policy if exists "couple members can read memory files" on storage.objects;
create policy "couple members can read memory files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'couple-memories'
    and public.is_couple_member()
  );

-- Only allowlisted members can upload, and only into the two expected folders.
-- The bucket's `allowed_mime_types` and `file_size_limit` enforce JPEG/PNG and
-- the 32 MB cap on every upload, so the policy does not need to inspect the
-- object's metadata (which may not be populated yet when RLS is checked).
drop policy if exists "couple members can upload memory files" on storage.objects;
create policy "couple members can upload memory files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'couple-memories'
    and public.is_couple_member()
    and (storage.foldername(name))[1] in ('original-photos', 'photo-strips')
  );

-- Needed if an object is ever replaced in place (the app uploads new unique
-- filenames instead of overwriting).
drop policy if exists "couple members can update memory files" on storage.objects;
create policy "couple members can update memory files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'couple-memories'
    and public.is_couple_member()
  )
  with check (
    bucket_id = 'couple-memories'
    and public.is_couple_member()
    and (storage.foldername(name))[1] in ('original-photos', 'photo-strips')
  );

-- Both members can delete files from the shared bucket.
drop policy if exists "couple members can delete memory files" on storage.objects;
create policy "couple members can delete memory files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'couple-memories'
    and public.is_couple_member()
  );

-- ----------------------------------------------------------------------------
--  4. Add the two authorized accounts to the allowlist
--     First create both users in Authentication → Users (email + password,
--     "Auto Confirm User" on), then run this with their real emails:
-- ----------------------------------------------------------------------------
-- insert into public.couple_members (user_id, email, display_name)
-- select id, email, 'Me'
-- from auth.users
-- where email = 'you@example.com'
-- on conflict (user_id) do nothing;
--
-- insert into public.couple_members (user_id, email, display_name)
-- select id, email, 'My Love'
-- from auth.users
-- where email = 'partner@example.com'
-- on conflict (user_id) do nothing;
--
-- Verify:
-- select user_id, email, display_name, created_at from public.couple_members;
