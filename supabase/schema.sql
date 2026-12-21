-- ============================================================================
--  Christmas Together — Supabase schema, RLS and private storage
--  Run this whole file once in Supabase → SQL Editor → New query.
--  It is safe to re-run: tables, columns, policies and the bucket are
--  idempotent, so re-running it upgrades an existing project in place.
--
--  Gallery spaces:
--    couple_members.space / photos.space  ->  which private gallery a member or
--    memory belongs to. Accounts with the SAME space share a gallery (the two
--    couple accounts use the default 'couple'). An account with its own unique
--    space (e.g. 'solo-<uuid>') gets a completely separate private gallery.
-- ============================================================================

-- ----------------------------------------------------------------------------
--  1. Allowlist (the only accounts allowed to touch the collection)
-- ----------------------------------------------------------------------------
create table if not exists public.couple_members (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  email        text,
  display_name text,
  -- Shared gallery key. Defaults to the couple's shared gallery.
  space        text not null default 'couple',
  created_at   timestamptz not null default now()
);

-- Upgrade projects created before `space` existed.
alter table public.couple_members
  add column if not exists space text not null default 'couple';

alter table public.couple_members enable row level security;

-- Table grants: RLS decides which rows a member can see, but the authenticated
-- role still needs explicit SQL privileges on the table. Some projects don't
-- inherit default grants when a table is created from the SQL editor.
grant usage on schema public to authenticated;

revoke all on table public.couple_members from anon, authenticated;
grant select on table public.couple_members to authenticated;

-- A signed-in user may only check their own invite. Adding, removing or moving
-- members between galleries is deliberately not possible from the client —
-- use the SQL editor below.
drop policy if exists "members can read their own invite" on public.couple_members;
create policy "members can read their own invite"
  on public.couple_members
  for select
  to authenticated
  using (user_id = auth.uid());

-- Security-definer helpers used by photo and storage policies. They bypass RLS
-- internally (the function owner is postgres) so policies on other tables don't
-- recurse, and they only answer for the current user.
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

create or replace function public.current_space()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select space
  from public.couple_members
  where user_id = auth.uid()
  limit 1;
$$;

-- True when the current allowlisted member may access a Storage object path.
-- Objects are stored as `{folder}/{owner_user_id}/{filename}`, so access is
-- granted only when the path's owner belongs to the SAME gallery space as the
-- current user. Couple members share 'couple'; a solo account only sees its
-- own folder.
create or replace function public.can_access_memory_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.couple_members me
    join public.couple_members owner on owner.space = me.space
    where me.user_id = auth.uid()
      and split_part(object_name, '/', 1) in ('original-photos', 'photo-strips')
      and lower(split_part(object_name, '/', 2)) = owner.user_id::text
  );
$$;

revoke all on function public.is_couple_member() from public;
revoke all on function public.is_couple_member() from anon;
grant execute on function public.is_couple_member() to authenticated;

revoke all on function public.current_space() from public;
revoke all on function public.current_space() from anon;
grant execute on function public.current_space() to authenticated;

revoke all on function public.can_access_memory_object(text) from public;
revoke all on function public.can_access_memory_object(text) from anon;
grant execute on function public.can_access_memory_object(text) to authenticated;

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
  -- Which private gallery this memory belongs to. Must match the signed-in
  -- member's space; existing memories default to the shared 'couple' gallery.
  space          text not null default 'couple',
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at     timestamptz not null default now()
);

-- Upgrade projects created before `space` existed. Existing rows inherit
-- 'couple', as do the two original couple accounts.
alter table public.photos
  add column if not exists space text not null default 'couple';

create index if not exists photos_created_at_idx on public.photos (created_at desc);
create index if not exists photos_space_created_at_idx on public.photos (space, created_at desc);
create index if not exists photos_user_id_idx on public.photos (user_id);

alter table public.photos enable row level security;

-- Table grants (RLS still restricts every row to the member's gallery space).
revoke all on table public.photos from anon, authenticated;
grant select, insert, update, delete on table public.photos to authenticated;

-- Any allowlisted member can read/add/delete memories in their OWN gallery
-- space only. Members sharing a space (the couple) see the same collection;
-- a solo account with its own space is fully isolated.
drop policy if exists "couple members can read photos" on public.photos;
create policy "couple members can read photos"
  on public.photos
  for select
  to authenticated
  using (
    public.is_couple_member()
    and space = public.current_space()
  );

drop policy if exists "couple members can add photos" on public.photos;
create policy "couple members can add photos"
  on public.photos
  for insert
  to authenticated
  with check (
    public.is_couple_member()
    and space = public.current_space()
    and user_id = auth.uid()
  );

drop policy if exists "couple members can update photos" on public.photos;
create policy "couple members can update photos"
  on public.photos
  for update
  to authenticated
  using (
    public.is_couple_member()
    and space = public.current_space()
  )
  with check (
    public.is_couple_member()
    and space = public.current_space()
  );

drop policy if exists "couple members can delete photos" on public.photos;
create policy "couple members can delete photos"
  on public.photos
  for delete
  to authenticated
  using (
    public.is_couple_member()
    and space = public.current_space()
  );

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

-- Only allowlisted members can list / download (signed URLs included), and
-- only files whose owner folder belongs to their own gallery space.
drop policy if exists "couple members can read memory files" on storage.objects;
create policy "couple members can read memory files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'couple-memories'
    and public.can_access_memory_object(name)
  );

-- Only allowlisted members can upload, only into their OWN folder and only into
-- the two expected folders. The bucket's `allowed_mime_types` and
-- `file_size_limit` enforce JPEG/PNG and the 32 MB cap on every upload, so the
-- policy does not need to inspect object metadata (which may not be populated
-- yet when RLS is checked).
drop policy if exists "couple members can upload memory files" on storage.objects;
create policy "couple members can upload memory files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'couple-memories'
    and split_part(name, '/', 2) = auth.uid()::text
    and public.can_access_memory_object(name)
  );

-- Needed if an object is ever replaced in place (the app uploads new unique
-- filenames instead of overwriting). Restricted to the same gallery space.
drop policy if exists "couple members can update memory files" on storage.objects;
create policy "couple members can update memory files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'couple-memories'
    and public.can_access_memory_object(name)
  )
  with check (
    bucket_id = 'couple-memories'
    and split_part(name, '/', 2) = auth.uid()::text
    and public.can_access_memory_object(name)
  );

-- Members can delete files in their own shared gallery space (so a couple can
-- remove each other's memories); a solo account can only delete its own files.
drop policy if exists "couple members can delete memory files" on storage.objects;
create policy "couple members can delete memory files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'couple-memories'
    and public.can_access_memory_object(name)
  );

-- ----------------------------------------------------------------------------
--  4. Add authorized accounts to the allowlist
--     First create the users in Authentication → Users (email + password,
--     "Auto Confirm User" on), then run these in the SQL editor.
-- ----------------------------------------------------------------------------
-- Two couple accounts sharing the default 'couple' gallery:
--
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
-- A third account with its OWN separate private gallery (unique space):
--
-- insert into public.couple_members (user_id, email, display_name, space)
-- select id, email, 'Individual', 'solo-' || id::text
-- from auth.users
-- where email = 'third@example.com'
-- on conflict (user_id) do update
--   set space = excluded.space;
--
-- Or convert an existing allowlist row to its own gallery:
--
-- update public.couple_members
-- set space = 'solo-' || user_id::text
-- where email = 'third@example.com';
--
-- Verify:
-- select user_id, email, display_name, space, created_at from public.couple_members;
