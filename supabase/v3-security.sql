-- ============================================================
-- Security hardening. Run in the Supabase SQL Editor after v3-docket.sql.
-- Safe to run more than once.
--   1. Writes are allowed for YOUR account only, not "any signed-in account".
--   2. Drafts are readable only by you.
--   3. Storage: nobody can list the bucket; uploads are images/PDF, 10 MB max.
--   4. Audit log of every create, edit and delete, written by the database.
--   5. GIA wording.
-- Then, after enrolling 2FA in the Desk, run v3-mfa.sql.
-- ============================================================

-- ---------- 1. OWNER ALLOW-LIST ----------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admin_users enable row level security; -- no policies: invisible through the API

-- Sign-ups are disabled, so every existing account is yours. Check the result below.
insert into public.admin_users (user_id) select id from auth.users on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid())
$$;

-- ---------- 2. TABLE POLICIES ----------
do $$
declare t text;
begin
  foreach t in array array['site_settings','lab_categories','labs','experience','certifications','recommendations','dispatches','docket_matters'] loop
    continue when to_regclass('public.' || t) is null;
    execute format('drop policy if exists %I on public.%I', 'admin write', t);
    execute format('drop policy if exists %I on public.%I', 'admin write 2fa', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      'admin write', t);
  end loop;
end $$;

-- The old "any signed-in account" write policies.
drop policy if exists "admin write settings"   on site_settings;
drop policy if exists "admin write cats"       on lab_categories;
drop policy if exists "admin write labs"       on labs;
drop policy if exists "admin write exp"        on experience;
drop policy if exists "admin write certs"      on certifications;
drop policy if exists "admin write recs"       on recommendations;
drop policy if exists "admin write dispatches" on dispatches;
drop policy if exists "admin write matters"    on docket_matters;

-- Drafts: visible to you only.
drop policy if exists "public read labs" on labs;
create policy "public read labs" on labs for select using (published or public.is_admin());
drop policy if exists "public read recs" on recommendations;
create policy "public read recs" on recommendations for select using (published or public.is_admin());
drop policy if exists "public read dispatches" on dispatches;
create policy "public read dispatches" on dispatches for select using (published or public.is_admin());
drop policy if exists "public read matters" on docket_matters;
create policy "public read matters" on docket_matters for select using (published or public.is_admin());

-- ---------- 3. STORAGE ----------
-- Public file links keep working (public bucket); listing the bucket needs your session.
-- No SVG: an SVG can carry script.
update storage.buckets
   set file_size_limit = 10485760,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif','application/pdf']
 where id = 'media';

drop policy if exists "public read media"  on storage.objects;
drop policy if exists "admin list media"   on storage.objects;
drop policy if exists "admin upload media" on storage.objects;
drop policy if exists "admin update media" on storage.objects;
drop policy if exists "admin delete media" on storage.objects;
create policy "admin list media"   on storage.objects for select to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "admin upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "admin update media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "admin delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- ---------- 4. AUDIT LOG ----------
-- Written by a trigger, so every change is recorded however it was made (Desk, API, SQL Editor).
-- Nobody can edit or delete entries through the API; only you can read them.
create table if not exists public.audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor       uuid default auth.uid(),
  actor_email text default (auth.jwt() ->> 'email'),
  aal         text default (auth.jwt() ->> 'aal'),
  action      text not null,
  table_name  text not null,
  row_id      text,
  label       text,
  changed     text[],
  old         jsonb,
  new         jsonb
);
create index if not exists audit_log_at on public.audit_log (at desc);
alter table public.audit_log enable row level security;
drop policy if exists "admin read audit" on public.audit_log;
create policy "admin read audit" on public.audit_log for select to authenticated using (public.is_admin());
revoke insert, update, delete, truncate on public.audit_log from anon, authenticated;

create or replace function public.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  r jsonb := coalesce(n, o);
  diff text[];
begin
  if tg_op = 'UPDATE' then
    select array_agg(k.key order by k.key) into diff
      from jsonb_object_keys(n) as k(key)
     where n -> k.key is distinct from o -> k.key and k.key <> 'updated_at';
    if diff is null then return null; end if; -- saved with no real change
  end if;
  insert into public.audit_log (action, table_name, row_id, label, changed, old, new)
  values (lower(tg_op), tg_table_name, coalesce(r ->> 'id', r ->> 'key'),
          coalesce(r ->> 'title', r ->> 'role', r ->> 'key', r ->> 'name'), diff, o, n);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['site_settings','labs','experience','certifications','dispatches','docket_matters','lab_categories','recommendations'] loop
    continue when to_regclass('public.' || t) is null;
    execute format('drop trigger if exists audit on public.%I', t);
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit()', t);
  end loop;
end $$;
-- ponytail: entries are kept forever (a few KB each). If it ever grows, archive with:
--   delete from public.audit_log where at < now() - interval '2 years';

-- ---------- 5. GIA WORDING (logged above as a change by the SQL Editor) ----------
update site_settings
   set value = replace(value::text, 'President of UTSA’s intelligence association', 'President of the Global Intelligence Association at UTSA')::jsonb
 where value::text like '%UTSA’s intelligence association%';
update labs
   set summary = replace(summary, 'UTSA’s intelligence association site', 'The Global Intelligence Association at UTSA’s site')
 where summary like '%UTSA’s intelligence association%';

-- ---------- CHECK ----------
-- Should list exactly one email: yours.
select u.email as admin from public.admin_users a join auth.users u on u.id = a.user_id;
