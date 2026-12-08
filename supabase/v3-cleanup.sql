-- ============================================================
-- Remove what v2 left behind. Run after v3-mfa.sql. Safe to re-run.
-- Nothing with content is deleted: a table or column that still holds
-- data is kept, and a notice in the output says which one.
-- ============================================================

do $$
declare
  n int;
  c text;
begin
  -- Recommendations were dropped from the site.
  if to_regclass('public.recommendations') is not null then
    select count(*) into n from public.recommendations;
    if n = 0 then drop table public.recommendations;
    else raise notice 'KEPT recommendations: it has % row(s). Delete them first if you really want it gone.', n;
    end if;
  end if;

  -- Case files use "type" instead of categories.
  if to_regclass('public.lab_categories') is not null then
    select count(*) into n from public.lab_categories;
    if n = 0 then drop table public.lab_categories;
    else raise notice 'KEPT lab_categories: it has % row(s).', n;
    end if;
  end if;

  -- v2 case-file columns nothing reads any more.
  foreach c in array array['category', 'links', 'files', 'lab_date'] loop
    continue when not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'labs' and column_name = c);
    execute format(
      'select count(*) from public.labs where %1$I is not null and %1$I::text not in (%2$L, %3$L, %4$L)',
      c, '', '{}', '[]') into n;
    if n = 0 then execute format('alter table public.labs drop column %I', c);
    else raise notice 'KEPT labs.%: % row(s) still have a value.', c, n;
    end if;
  end loop;
end $$;
