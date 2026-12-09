-- ============================================================
-- Let a passkey sign-in save, without the 6-digit code. Run after v3-mfa.sql.
-- A passkey is two factors in one (the device + your fingerprint, face or PIN),
-- so a session signed in with one counts the same as password + code (aal2).
-- Password alone stays read-only. Public reads are unchanged. Safe to re-run.
-- ============================================================

-- True when this session is password + 2FA (aal2), or was signed in with a passkey.
create or replace function public.verified_session() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
      or exists (
        select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) e
        where coalesce(e ->> 'method', e #>> '{}') ~* '(passkey|webauthn)'
      )
$$;

do $$
declare t text;
begin
  foreach t in array array['site_settings','lab_categories','labs','experience','certifications','recommendations','dispatches','docket_matters'] loop
    continue when to_regclass('public.' || t) is null;
    execute format('drop policy if exists %I on public.%I', 'admin write', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (public.is_admin() and public.verified_session())
         with check (public.is_admin() and public.verified_session())',
      'admin write', t);
  end loop;
end $$;

drop policy if exists "admin upload media" on storage.objects;
drop policy if exists "admin update media" on storage.objects;
drop policy if exists "admin delete media" on storage.objects;
create policy "admin upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin() and public.verified_session());
create policy "admin update media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin() and public.verified_session());
create policy "admin delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin() and public.verified_session());

-- Security log: record passkey sessions as "passkey" rather than "password only".
alter table if exists public.audit_log alter column aal set default (
  case when public.verified_session() and coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then 'passkey' else auth.jwt() ->> 'aal' end
);

-- Check: every write policy should call verified_session().
select tablename, policyname, qual from pg_policies where policyname like 'admin%' order by 1;
