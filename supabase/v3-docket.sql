-- ============================================================
-- The Docket covers many matters (rules, cases), not one.
-- Run once in Supabase SQL Editor, after v3.sql. Safe to re-run.
--   * new docket_matters table, one row per matter
--   * dispatches.matter links a story/filing to its matter
--   * the Rule 707 lead + timeline move out of site_settings.docket
--     into the first matter (seeded UNPUBLISHED)
-- site_settings.docket keeps what is global: ticker, hypotheticals.
-- ============================================================

create table if not exists docket_matters (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,                   -- short name for tabs: "Rule 707"
  caption text default '',               -- "IN RE: PROPOSED FEDERAL RULE OF EVIDENCE 707,"
  subcaption text default '',            -- "Machine-Generated Evidence"
  details jsonb default '[]'::jsonb,     -- [{label, value}]: BODY, COMMENTS CLOSED, COURT…
  status text default '',                -- "Not advanced (May 2026)"
  status_as_of text default '',
  timeline jsonb default '[]'::jsonb,    -- [{date, text, highlight}]
  featured boolean default false,        -- the lead matter on /docket
  published boolean default false,
  sort int default 0,
  created_at timestamptz not null default now()
);
alter table docket_matters enable row level security;
drop policy if exists "public read matters" on docket_matters;
create policy "public read matters" on docket_matters for select
  using (published = true or auth.role() = 'authenticated');
drop policy if exists "admin write matters" on docket_matters;
create policy "admin write matters" on docket_matters for all to authenticated
  using (true) with check (true);

alter table dispatches add column if not exists matter text
  references docket_matters (slug) on update cascade on delete set null;

-- ---------- MOVE RULE 707 OUT OF SETTINGS ----------
insert into docket_matters (slug, title, caption, subcaption, details, status, status_as_of, timeline, featured, published)
select
  'rule-707',
  'Rule 707',
  coalesce(value #>> '{lead,caption}', ''),
  coalesce(value #>> '{lead,subcaption}', ''),
  jsonb_build_array(
    jsonb_build_object('label', 'BODY', 'value', coalesce(value #>> '{lead,body_label}', '')),
    jsonb_build_object('label', 'COMMENTS CLOSED', 'value', coalesce(value #>> '{lead,comments_closed}', ''))
  ),
  coalesce(value #>> '{lead,status}', ''),
  coalesce(value #>> '{lead,status_as_of}', ''),
  coalesce(value -> 'timeline', '[]'::jsonb),
  true,
  false
from site_settings
where key = 'docket' and value ? 'lead'
on conflict (slug) do nothing;

update site_settings set value = value - 'lead' - 'timeline', updated_at = now()
where key = 'docket';

update dispatches set matter = 'rule-707'
where slug in ('when-the-witness-is-a-machine', 'rule-707-plain-english') and matter is null;
