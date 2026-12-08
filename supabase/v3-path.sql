-- ============================================================
-- About page sections. Run once in the SQL Editor (safe to re-run).
-- Each experience row gets a kind:
--   work  → Experience timeline
--   org   → Organizations & volunteering
--   award → Certifications & awards (alongside the certifications table)
-- ============================================================

alter table experience add column if not exists kind text not null default 'work';
alter table experience drop constraint if exists experience_kind_check;
alter table experience add constraint experience_kind_check check (kind in ('work', 'org', 'award'));

update experience set kind = 'org'
 where org ilike any (array['%Global Intelligence%', '%CodeQuantum%', '%Middle Eastern North African%', '%Red Cross%']);
update experience set kind = 'award' where role = 'VICEROY Scholar';

-- The two ACE honors get their own entries under Certifications & awards.
insert into certifications (sort, title, issuer, status, issued, description)
select v.* from (values
  (0, 'Distinguished Graduate', 'Advanced Course in Engineering (ACE)', 'Issued', 'AUG 2026', 'Graduated first in the 2026 cohort.'),
  (0, 'Leader of Consequence Award', 'Advanced Course in Engineering (ACE)', 'Issued', 'AUG 2026', '')
) as v (sort, title, issuer, status, issued, description)
where not exists (select 1 from certifications c where c.title = v.title);

-- Check
select kind, role, org from experience order by kind, sort;
