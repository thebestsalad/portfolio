-- ============================================================
-- Require 2FA for every write. Run ONLY after you have enrolled an
-- authenticator app from the new admin's Security page (Phase 4) —
-- before that, this locks the current admin out of saving.
-- A password alone then gives a read-only session: every insert,
-- update, delete and upload needs a session verified with the code
-- (JWT "aal" = aal2). Public reads are unchanged.
-- ============================================================

do $$
declare t text;
begin
  foreach t in array array['site_settings','lab_categories','labs','experience','certifications','recommendations','dispatches','docket_matters'] loop
    execute format('drop policy if exists %I on %I', 'admin write 2fa', t);
    execute format(
      'create policy %I on %I for all to authenticated
         using ((auth.jwt() ->> ''aal'') = ''aal2'') with check ((auth.jwt() ->> ''aal'') = ''aal2'')',
      'admin write 2fa', t);
  end loop;
end $$;

-- schema.sql named its write policies by short names; remove those too.
drop policy if exists "admin write settings" on site_settings;
drop policy if exists "admin write cats"     on lab_categories;
drop policy if exists "admin write labs"     on labs;
drop policy if exists "admin write exp"      on experience;
drop policy if exists "admin write certs"    on certifications;
drop policy if exists "admin write recs"     on recommendations;
drop policy if exists "admin write dispatches" on dispatches;
drop policy if exists "admin write matters"    on docket_matters;

-- Storage (media bucket)
drop policy if exists "admin upload media" on storage.objects;
drop policy if exists "admin update media" on storage.objects;
drop policy if exists "admin delete media" on storage.objects;
create policy "admin upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (auth.jwt() ->> 'aal') = 'aal2');
create policy "admin update media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (auth.jwt() ->> 'aal') = 'aal2');
create policy "admin delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (auth.jwt() ->> 'aal') = 'aal2');

-- Check: every row here should say aal2.
-- select tablename, policyname, qual from pg_policies where policyname like 'admin%';
