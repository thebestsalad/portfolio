-- ============================================================
-- Require 2FA for every write. Run after v3-security.sql, and ONLY after
-- you have added an authenticator app on the Desk's Security page —
-- before that, this locks you out of saving.
-- A password alone then gives a read-only session: every insert, update,
-- delete and upload needs your account AND a session verified with the
-- code (JWT "aal" = aal2). Public reads are unchanged. Safe to re-run.
-- ============================================================

do $$
declare t text;
begin
  foreach t in array array['site_settings','lab_categories','labs','experience','certifications','recommendations','dispatches','docket_matters'] loop
    continue when to_regclass('public.' || t) is null;
    execute format('drop policy if exists %I on public.%I', 'admin write', t);
    execute format('drop policy if exists %I on public.%I', 'admin write 2fa', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (public.is_admin() and (auth.jwt() ->> ''aal'') = ''aal2'')
         with check (public.is_admin() and (auth.jwt() ->> ''aal'') = ''aal2'')',
      'admin write', t);
  end loop;
end $$;

-- Storage (media bucket)
drop policy if exists "admin upload media" on storage.objects;
drop policy if exists "admin update media" on storage.objects;
drop policy if exists "admin delete media" on storage.objects;
create policy "admin upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin() and (auth.jwt() ->> 'aal') = 'aal2');
create policy "admin update media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin() and (auth.jwt() ->> 'aal') = 'aal2');
create policy "admin delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin() and (auth.jwt() ->> 'aal') = 'aal2');

-- Check: every write policy should mention aal2.
select tablename, policyname, qual from pg_policies where policyname like 'admin%' order by 1;
