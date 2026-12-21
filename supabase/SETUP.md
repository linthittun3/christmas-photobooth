# Supabase setup — Our Memories

Everything below happens once. The frontend only ever needs your **Project URL**
and **anon / publishable key**; the service-role key never leaves Supabase.

## 1. Create the project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. Pick a region close to you and save the database password somewhere safe.

## 2. Create the tables, RLS policies and private bucket

1. Open **SQL Editor → New query**.
2. Paste the entire contents of [`supabase/schema.sql`](./schema.sql) and click **Run**.
3. This creates:
   - `public.couple_members` — the allowlist, with a `space` column that decides
     which private gallery each account belongs to.
   - `public.photos` — metadata for every saved keepsake (newest first), also
     tagged with `space`.
   - `public.is_couple_member()`, `public.current_space()` and
     `public.can_access_memory_object()` — security-definer helpers used by all
     photo and storage policies.
   - The **private** bucket `couple-memories` (32 MB limit, JPEG/PNG only) with
     space-scoped select / insert / update / delete policies.
4. In **Storage → Buckets**, confirm `couple-memories` is listed and marked
   **Private** (`Public = false`).

> **Upgrading an existing project:** re-run the updated `supabase/schema.sql`.
> It is idempotent and adds `space` to both tables (existing couple accounts
> and existing memories become `space = 'couple'`), updates the RLS and Storage
> policies, and grants execute on the new helper functions. Then isolate the
> individual account with the SQL shown in [Adding an individual account](#adding-an-individual-account-private-gallery).

## 3. Configure Authentication

1. Go to **Authentication → Providers → Email** and make sure **Email** is
   enabled.
2. Turn **OFF** “Allow new users to sign up” — this booth is invitation-only.
   The allowlist protects data even if signups stay on, but disabling signups
   keeps strangers from creating accounts at all.
3. Go to **Authentication → URL Configuration**:
   - **Site URL:** `https://linthittun3.github.io/christmas-photobooth/`
   - **Redirect URLs:** add
     - `https://linthittun3.github.io/christmas-photobooth/`
     - `https://linthittun3.github.io/christmas-photobooth/**`
     - `http://localhost:3000/**` (for local development)

## 4. Create the two couple accounts

1. Go to **Authentication → Users → Add user → Create new user**.
2. Enter the email and password for the first person and tick **Auto Confirm
   User**. Repeat for the second person.
3. Copy each user's **UID** from the users list.

## 5. Add both accounts to the allowlist

Run this in the **SQL Editor**, replacing the emails with your real ones:

```sql
insert into public.couple_members (user_id, email, display_name)
select id, email, 'Me'
from auth.users
where email = 'you@example.com'
on conflict (user_id) do nothing;

insert into public.couple_members (user_id, email, display_name)
select id, email, 'My Love'
from auth.users
where email = 'partner@example.com'
on conflict (user_id) do nothing;

select user_id, email, display_name, space, created_at from public.couple_members;
```

You should see exactly two rows, both with `space = 'couple'` — they share one
gallery. To revoke someone's access later:

```sql
delete from public.couple_members where email = 'someone@example.com';
```

### Adding an individual account (private gallery)

An extra account can be given its **own isolated gallery**. Accounts with the
same `space` share photos; an account with a unique `space` sees, saves and
deletes only its own photos. Storage objects are isolated the same way, even
against direct API calls.

1. **Authentication → Users → Add user → Create new user** (tick **Auto
   Confirm User**).
2. In **SQL Editor**, run:

   ```sql
   insert into public.couple_members (user_id, email, display_name, space)
   select id, email, 'Individual', 'solo-' || id::text
   from auth.users
   where email = 'individual@example.com'
   on conflict (user_id) do update
     set space = excluded.space;
   ```

   If the account is already in `couple_members`, convert it instead:

   ```sql
   update public.couple_members
   set space = 'solo-' || user_id::text
   where email = 'individual@example.com';
   ```

3. Sign in with that account. Its gallery starts empty and shows only photos it
   saves; the couple accounts never see those photos, and vice versa.

> The couple accounts keep the default `space = 'couple'`. Do not give the
> individual account the value `'couple'` unless you want it to share the
> couple gallery. Existing memories stay in the couple gallery.

## 6. Copy the public API credentials

In **Project Settings → API** (or **Project Settings → API Keys**) copy:

- **Project URL** → `https://YOUR-PROJECT-REF.supabase.co`
- **anon / publishable key** → starts with `eyJ...` (legacy anon) or `sb_publishable_...`

> Never copy the `service_role` / `secret` key into the website, `.env.local`,
> or GitHub Actions. Those keys bypass every RLS policy.

## 7. Local environment

Create `.env.local` in the project root (already git-ignored):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_OR_PUBLISHABLE_KEY
```

`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` also work as build-time aliases
(`next.config.ts` maps them), because the request mentioned Vite-style names.

Restart `npm run dev`, open the site, click **Gallery** (or **Sign in**) and log
in with one of the allowlisted accounts.

## 8. GitHub Pages deployment

1. In the GitHub repo go to **Settings → Secrets and variables → Actions**.
2. Under **Variables** (or **Secrets**) add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Push to `main` (or run the **Deploy to GitHub Pages** workflow manually).
4. `.github/workflows/deploy.yml` passes both values into `npm run build`; Next
   inlines them into the static export under the `/christmas-photobooth/` base
   path. No server is needed.

## Troubleshooting

- **`permission denied for table couple_members` or `permission denied for table photos`** — the `authenticated` role is missing table grants. Re-run `supabase/schema.sql` (it is idempotent) or run the grant statements below in the SQL Editor:

  ```sql
  grant usage on schema public to authenticated;
  revoke all on table public.couple_members from anon, authenticated;
  grant select on table public.couple_members to authenticated;
  revoke all on table public.photos from anon, authenticated;
  grant select, insert, update, delete on table public.photos to authenticated;
  revoke all on function public.is_couple_member() from public, anon;
  grant execute on function public.is_couple_member() to authenticated;
  revoke all on function public.current_space() from public, anon;
  grant execute on function public.current_space() to authenticated;
  revoke all on function public.can_access_memory_object(text) from public, anon;
  grant execute on function public.can_access_memory_object(text) to authenticated;
  ```

- **Something about `space` is missing after upgrading** — re-run the updated
  `supabase/schema.sql`; it adds the `space` columns, new helper functions and
  updated policies. Then refresh the site and sign in again.

- **“This account isn’t on the couple allowlist yet”** — make sure the signed-in user’s UUID has a row in `public.couple_members`:

  ```sql
  select user_id, email, display_name, space from public.couple_members;
  ```

- **`row-level security policy` errors while saving** — confirm the signed-in user is in `couple_members`, that its `space` matches its gallery, and that `couple-memories` is a **Private** bucket with the policies from `schema.sql`.

## 9. Quick verification checklist

- [ ] Signing in with a wrong password shows a friendly error.
- [ ] An account that is **not** in `couple_members` is rejected and signed out.
- [ ] After signing in, refreshing the page keeps you signed in.
- [ ] In the booth, take a single photo → **Save to Our Memories** → progress
      shows, then a success toast appears.
- [ ] Do the same for a 4-photo strip.
- [ ] Gallery shows the new memories newest first; preview and download work.
- [ ] Open the site on another browser/phone, sign in with the other couple
      account, and see the same memories.
- [ ] Sign in with the individual account: its gallery is empty of couple
      memories, and anything it saves is invisible to the couple accounts.
- [ ] Delete a memory → it disappears from every device and from
      **Storage → couple-memories**.
- [ ] `Storage → couple-memories` is private; opening a raw object URL without a
      signed URL returns an error.
- [ ] `curl` the public REST endpoint with only the anon key — it returns `[]`
      or nothing for unrelated users, never rows or files.
