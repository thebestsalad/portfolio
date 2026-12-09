import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { TAG_COLORS } from '../lib/data'
import { pdfFirstPage } from '../lib/pdf'
import { SettingsEditor, SubTabs, TableEditor, UploadButton, BTN_GHOST, IMAGE_TYPES, LABEL } from './kit'

// Old profiles kept fixed `socials` (github, linkedin, htb); turn them into named links once.
const withLinks = ({ socials, ...p }) => ({
  ...p,
  links: p.links || [['GitHub', socials?.github], ['LinkedIn', socials?.linkedin]].filter(([, url]) => url).map(([label, url]) => ({ label, url }))
})

const slugify = (s = '') =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 80)
const withSlug = (r) => ({ ...r, slug: r.slug || slugify(r.title) })

// ---------------- CASE FILES ----------------
const LENS = (side) => ({
  key: side,
  label: side === 'red' ? 'Attacker view' : 'Defender view',
  type: 'object',
  of: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'pane', label: 'Pane label', type: 'text', mono: true, hint: 'e.g. attacker@kali, burp · request, defender notes' },
    { key: 'text', label: 'Narrative', type: 'textarea' },
    { key: 'code', label: 'Code pane', type: 'textarea', rows: 6, mono: true, wide: true }
  ]
})

const CASE_SCHEMA = [
  { key: 'case_no', label: 'Case no.', type: 'text', mono: true },
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'slug', label: 'URL slug', type: 'text', mono: true, hint: 'Leave empty to make one from the title.' },
  { key: 'type', label: 'Type', type: 'select', options: Object.keys(TAG_COLORS) },
  { key: 'status', label: 'Stamp', type: 'select', options: ['CLOSED', 'IN PROGRESS'] },
  { key: 'opened', label: 'Opened', type: 'text', hint: 'Free text: 2025, Mar 2025…' },
  { key: 'tools', label: 'Tools', type: 'text' },
  { key: 'role', label: 'Role', type: 'text' },
  { key: 'target', label: 'Target', type: 'text' },
  { key: 'featured', label: 'Latest case file on Home', type: 'bool' },
  { key: 'summary', label: 'Summary (cards + report sheet)', type: 'textarea' },
  { key: 'tags', label: 'Extra type tags (TYPE: RED / IOT)', type: 'strings' },
  { key: 'cover_url', label: 'Exhibit A image (optional)', type: 'image', folder: 'cases', hint: 'Leave empty to use the report PDF’s first page, or to show no exhibit.' },
  { key: 'report_url', label: 'Full report (PDF)', type: 'file', folder: 'reports', accept: 'application/pdf' },
  {
    key: 'steps',
    label: 'Reconstruction steps',
    type: 'list',
    title: (s) => s.phase,
    of: [{ key: 'phase', label: 'Phase', type: 'text', hint: 'RECON, DISCOVERY, EXPLOIT…' }, LENS('red'), LENS('blue')]
  },
  {
    key: 'findings',
    label: 'Findings',
    type: 'list',
    title: (f) => f.title,
    of: [
      { key: 'severity', label: 'Severity', type: 'text', mono: true },
      { key: 'title', label: 'Finding', type: 'text' },
      { key: 'impact', label: 'Impact and root cause', type: 'textarea', wide: true }
    ]
  },
  { key: 'description', label: 'Full write-up (markdown)', type: 'markdown', hint: '## heading · - list item · ``` code block ``` · blank line between paragraphs' }
]

const nextCaseNo = (rows) => {
  const n = Math.max(0, ...rows.map((r) => Number(/(\d+)$/.exec(r.case_no || '')?.[1] || 0)))
  return `CF-${String(n + 1).padStart(2, '0')}`
}

function FolderPreview({ c }) {
  return (
    <div>
      <div className={`${LABEL} mb-2.5`}>Live preview</div>
      <div className="relative pt-[30px]">
        <div className="absolute z-[1] top-0 left-0 w-[130px] h-9 bg-white text-black rounded-t-[10px] flex items-center justify-between px-3 font-mono font-bold text-[13px]">
          <span>{c.case_no}</span>
          <span className="w-[9px] h-[9px] rounded-full" style={{ background: TAG_COLORS[c.type] }} />
        </div>
        <div className="absolute top-4 left-3.5 right-3.5 h-[60px] bg-sheet" />
        <div className="relative bg-panel rounded-[0_6px_6px_6px] shadow-[inset_0_0_0_1px_rgb(var(--c-line-strong))] p-[18px] min-h-[230px] flex flex-col gap-2.5">
          <div className="bg-white text-black px-2.5 py-2 font-mono text-[11px] leading-[1.6]">
            CASE NO. <b>{c.case_no}</b> · {c.type}
          </div>
          <div className="display text-[21px] leading-[0.98] tracking-[-0.03em]">{c.title || 'Untitled'}</div>
          <div className="font-mono text-xs leading-[1.55] text-fg-3">{c.summary}</div>
          <div className="mt-auto text-right">
            <span className={`stamp text-[13px] ${c.status === 'CLOSED' ? 'text-red' : 'text-white'}`}>{c.status}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------- CASE FILE JSON IMPORT ----------------
// Takes one case file object (see the brief) and keeps only what the editor knows, in the right shape.
// Anything that would end up in a link must be http(s), so pasted JSON can't plant a javascript: URL.
const str = (v) => (v === undefined || v === null ? '' : String(v).trim())
const url = (v) => (/^https?:\/\//i.test(str(v)) ? str(v) : '')
const lens = (v = {}) => ({ title: str(v.title), pane: str(v.pane), text: str(v.text), code: v.code === undefined ? '' : String(v.code) })

function caseFromJson(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('Each case file must be a JSON object.')
  const type = str(o.type).toUpperCase()
  const status = str(o.status).toUpperCase()
  const c = {
    case_no: str(o.case_no).toUpperCase(),
    title: str(o.title),
    slug: slugify(str(o.slug)),
    type: type in TAG_COLORS ? type : 'BUILD',
    status: status === 'IN PROGRESS' ? 'IN PROGRESS' : 'CLOSED',
    opened: str(o.opened),
    tools: Array.isArray(o.tools) ? o.tools.map(str).join(' · ') : str(o.tools),
    role: str(o.role),
    target: str(o.target),
    featured: o.featured === true,
    summary: str(o.summary),
    tags: Array.isArray(o.tags) ? o.tags.map(str).filter(Boolean) : [],
    cover_url: url(o.cover_url),
    report_url: url(o.report_url),
    steps: Array.isArray(o.steps) ? o.steps.map((s) => ({ phase: str(s?.phase).toUpperCase(), red: lens(s?.red), blue: lens(s?.blue) })) : [],
    findings: Array.isArray(o.findings) ? o.findings.map((f) => ({ severity: str(f?.severity).toUpperCase(), title: str(f?.title), impact: str(f?.impact) })) : [],
    description: str(o.description),
    published: false // always review an import before it goes live
  }
  if (!c.title) throw new Error('A case file in the JSON has no title.')
  return c
}

// No cover image but a report PDF? Its first page becomes the cover. The file is named after the PDF
// (pdf-cover-<hash>), so a new PDF gets a new cover, and an image you upload yourself is never touched.
const AUTO_COVER = '/cases/pdf-cover-'
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)

async function withCover(r) {
  const auto = !r.cover_url || r.cover_url.includes(AUTO_COVER)
  if (!auto) return r
  if (!r.report_url) return { ...r, cover_url: '' } // the PDF was removed: drop its cover too
  const path = `cases/pdf-cover-${hash(r.report_url)}.jpg`
  if (r.cover_url?.includes(path)) return r // already made from this PDF
  const blob = await pdfFirstPage(r.report_url)
  const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: 'image/jpeg', upsert: true })
  if (error) throw new Error(`Couldn’t make a cover from the PDF: ${error.message}`)
  return { ...r, cover_url: supabase.storage.from('media').getPublicUrl(path).data.publicUrl }
}

export const CasesView = ({ initialId }) => (
  <TableEditor
    table="labs"
    title="Case Files"
    schema={CASE_SCHEMA}
    order="case_no"
    ascending
    initialId={initialId}
    rowTitle={(r) => r.title}
    rowMeta={(r) => `${r.case_no || '—'} · ${r.type}`}
    blank={(rows) => ({ case_no: nextCaseNo(rows), title: '', slug: '', type: 'BUILD', status: 'CLOSED', published: false, featured: false, tags: [], steps: [], findings: [] })}
    prepare={(r) => withCover(withSlug(r))}
    publicPath={(r) => `/cases/${r.slug}`}
    preview={(c) => <FolderPreview c={c} />}
    fromJson={caseFromJson}
    matchKeys={['case_no', 'slug']}
  />
)

// ---------------- DISPATCHES ----------------
export function DispatchesView({ initialId }) {
  const [matters, setMatters] = useState(null)
  useEffect(() => {
    supabase.from('docket_matters').select('slug,title').order('sort').then(({ data }) => setMatters(data || []))
  }, [])
  if (!matters) return null
  const schema = [
    { key: 'title', label: 'Headline', type: 'text', wide: true },
    { key: 'slug', label: 'URL slug', type: 'text', mono: true, hint: 'Leave empty to make one from the headline.' },
    { key: 'kicker', label: 'Kicker', type: 'text', mono: true, hint: 'FIELD REPORT · IOT' },
    { key: 'published_at', label: 'Date', type: 'date' },
    { key: 'read_time', label: 'Read time', type: 'text', hint: '6 min read' },
    { key: 'matter', label: 'Docket matter', type: 'select', options: [['', '— none —'], ...matters.map((m) => [m.slug, m.title])] },
    { key: 'featured', label: 'Lead story (Home, Dispatches, its matter)', type: 'bool' },
    { key: 'docket', label: 'List under The Docket → Filings', type: 'bool' },
    { key: 'deck', label: 'Deck (one-line standfirst)', type: 'textarea', rows: 2 },
    { key: 'cover_url', label: 'Cover image', type: 'image', folder: 'dispatches' },
    { key: 'body', label: 'Body (markdown)', type: 'markdown', rows: 22, hint: '## heading · - list item · ``` code block ``` · blank line between paragraphs' }
  ]
  return (
    <TableEditor
      table="dispatches"
      title="Dispatches"
      schema={schema}
      initialId={initialId}
      rowTitle={(r) => r.title}
      rowMeta={(r) => [r.kicker, r.published_at].filter(Boolean).join(' · ')}
      blank={{ title: '', slug: '', published: false, featured: false, docket: false, matter: null }}
      prepare={withSlug}
      publicPath={(r) => `/dispatches/${r.slug}`}
    />
  )
}

// ---------------- THE DOCKET ----------------
const MATTER_SCHEMA = [
  { key: 'title', label: 'Short name (tabs)', type: 'text', hint: 'Rule 707' },
  { key: 'slug', label: 'URL slug', type: 'text', mono: true, hint: 'Leave empty to make one from the name.' },
  { key: 'caption', label: 'Caption', type: 'text', wide: true, hint: 'IN RE: PROPOSED FEDERAL RULE OF EVIDENCE 707,' },
  { key: 'subcaption', label: 'Subcaption (italic)', type: 'text' },
  { key: 'status', label: 'Status (shown in red)', type: 'text' },
  { key: 'status_as_of', label: 'Status as of', type: 'text' },
  { key: 'featured', label: 'Lead matter on The Docket', type: 'bool' },
  { key: 'sort', label: 'Tab order', type: 'number' },
  { key: 'details', label: 'Details (BODY, COURT, COMMENTS CLOSED…)', type: 'list', title: (d) => d.label, of: [
    { key: 'label', label: 'Label', type: 'text', mono: true },
    { key: 'value', label: 'Value', type: 'text' }
  ] },
  { key: 'timeline', label: 'Proceedings', type: 'list', title: (t) => [t.date, t.text].filter(Boolean).join(' — '), of: [
    { key: 'date', label: 'Date', type: 'text', mono: true, hint: 'MAY 2026' },
    { key: 'highlight', label: 'Highlight in red (latest)', type: 'bool' },
    { key: 'text', label: 'What happened', type: 'textarea', rows: 2, wide: true }
  ] }
]

const DESK_SCHEMA = [
  { key: 'tagline', label: 'Tagline under the masthead', type: 'textarea', rows: 2 },
  { key: 'show_ticker', label: 'Show the IN SESSION ticker', type: 'bool' },
  { key: 'ticker', label: 'Ticker items', type: 'strings' },
  { key: 'hypotheticals', label: 'You be the judge', type: 'list', title: (h) => h.short || h.caption, of: [
    { key: 'caption', label: 'Caption', type: 'text', mono: true, wide: true, hint: 'EXHIBIT 1 · STATE v. DOE (HYPOTHETICAL)' },
    { key: 'short', label: 'Short label (admin only)', type: 'text' },
    { key: 'key', label: 'Likely ruling', type: 'select', options: [['ADMIT', 'Admit'], ['EXCLUDE', 'Exclude'], ['MORE', 'Need foundation']] },
    { key: 'answer', label: 'Answer as shown (“Likely: …”)', type: 'text' },
    { key: 'facts', label: 'Facts', type: 'textarea', wide: true },
    { key: 'why', label: 'Why', type: 'textarea', rows: 4, wide: true }
  ] }
]

export function DocketView({ initialId }) {
  const [tab, setTab] = useState('matters')
  return (
    <>
      <SubTabs tabs={[['matters', 'Matters'], ['desk', 'Ticker & You be the judge']]} value={tab} onChange={setTab} />
      {tab === 'matters' ? (
        <TableEditor
          table="docket_matters"
          title="Matters"
          schema={MATTER_SCHEMA}
          order="sort"
          ascending
          initialId={initialId}
          rowTitle={(r) => r.title}
          rowMeta={(r) => r.status}
          blank={{ title: '', slug: '', published: false, featured: false, details: [], timeline: [], sort: 0 }}
          prepare={withSlug}
          publicPath={(r) => `/docket?matter=${r.slug}`}
        />
      ) : (
        <SettingsEditor settingKey="docket" title="The Docket desk" schema={DESK_SCHEMA} note="Shared across every matter." />
      )}
    </>
  )
}

// ---------------- BRIEFINGS ----------------
export const BriefingsView = () => (
  <SettingsEditor
    settingKey="briefings"
    title="Who’s reading?"
    note="One pitch per kind of visitor on Home. The button opens an email to you with its text as the subject."
    schema={[
      { key: 'roles', label: 'Readers', type: 'list', title: (r) => r.label, of: [
        { key: 'label', label: 'Button', type: 'text', hint: 'Recruiter' },
        { key: 'button', label: 'Call to action button', type: 'text', hint: 'Request résumé' },
        { key: 'cta', label: 'Call to action line', type: 'text', wide: true },
        { key: 'points', label: 'Points (three read best)', type: 'list', title: (p) => p.head, of: [
          { key: 'head', label: 'Headline', type: 'text', wide: true },
          { key: 'body', label: 'Body', type: 'textarea', rows: 2, wide: true }
        ] }
      ] }
    ]}
  />
)

// ---------------- ABOUT ----------------
const ABOUT_SCHEMA = [
  { key: 'greetings', label: 'Greeting', type: 'object', of: [
    { key: 'EN', label: 'English', type: 'text' },
    { key: 'AR', label: 'Arabic', type: 'text' },
    { key: 'FR', label: 'French', type: 'text' }
  ] },
  { key: 'languages', label: 'Language levels (shown beside the greeting)', type: 'list', title: (l) => l.name && `${l.name} · ${l.level}`, of: [
    { key: 'name', label: 'Language', type: 'select', options: ['English', 'Arabic', 'French'] },
    { key: 'level', label: 'Level', type: 'text' }
  ] },
  { key: 'portrait_url', label: 'Portrait (empty = profile photo)', type: 'image', folder: 'about' },
  { key: 'story', label: 'The story (first paragraph is the large lead)', type: 'strings', rows: 4 },
  { key: 'education', label: 'Education (its own section)', type: 'object', of: [
    { key: 'degree', label: 'Degree', type: 'text' },
    { key: 'school', label: 'School', type: 'text' },
    { key: 'grad', label: 'Graduation', type: 'text' },
    { key: 'gpa', label: 'GPA', type: 'text' },
    { key: 'focus', label: 'Concentration / minor', type: 'text', wide: true },
    { key: 'coursework', label: 'Relevant coursework', type: 'strings' }
  ] },
  { key: 'off_clock', label: 'Off the clock', type: 'list', title: (o) => o.label, of: [
    { key: 'label', label: 'Caption', type: 'text', wide: true },
    { key: 'image_url', label: 'Photo', type: 'image', folder: 'about' }
  ] }
]

export function AboutView() {
  const [tab, setTab] = useState('about')
  return (
    <>
      <SubTabs tabs={[['about', 'Page'], ['path', 'Experience, orgs & awards'], ['certs', 'Certifications']]} value={tab} onChange={setTab} />
      {tab === 'about' && <SettingsEditor settingKey="about" title="About" schema={ABOUT_SCHEMA} />}
      {tab === 'path' && (
        <TableEditor
          table="experience"
          title="Experience"
          publishable={false}
          order="sort"
          ascending
          rowTitle={(r) => r.role}
          rowMeta={(r) => [KINDS[r.kind || 'work'], r.dates].filter(Boolean).join(' · ')}
          blank={(rows) => ({ kind: 'work', role: '', org: '', dates: '', description: '', bullets: [], sort: rows.length + 1 })}
          schema={[
            { key: 'kind', label: 'Section on the About page', type: 'select', options: Object.entries(KINDS), wide: true },
            { key: 'role', label: 'Role / title', type: 'text', hint: 'Shown as “Role, Org” unless the role already names it.' },
            { key: 'org', label: 'Organization', type: 'text' },
            { key: 'dates', label: 'Dates', type: 'text', mono: true, hint: '2024 — NOW (red) · IN PROGRESS (green)' },
            { key: 'sort', label: 'Order', type: 'number' },
            { key: 'description', label: 'One line', type: 'textarea', rows: 2 },
            { key: 'bullets', label: 'Bullets (used when the line is empty)', type: 'strings' }
          ]}
        />
      )}
      {tab === 'certs' && (
        <TableEditor
          table="certifications"
          title="Certifications"
          publishable={false}
          order="sort"
          ascending
          rowTitle={(r) => r.title}
          rowMeta={(r) => [r.issuer, r.status].filter(Boolean).join(' · ')}
          blank={(rows) => ({ title: '', issuer: '', status: 'Issued', issued: '', sort: rows.length + 1 })}
          schema={[
            { key: 'title', label: 'Certification', type: 'text', wide: true },
            { key: 'issuer', label: 'Issuer', type: 'text' },
            { key: 'status', label: 'Status', type: 'select', options: ['Issued', 'In progress'] },
            { key: 'issued', label: 'Issued', type: 'text', mono: true },
            { key: 'sort', label: 'Order', type: 'number' },
            { key: 'description', label: 'Note', type: 'textarea', rows: 2 },
            { key: 'credential_url', label: 'Credential link', type: 'text', mono: true, wide: true }
          ]}
        />
      )}
    </>
  )
}

const KINDS = { work: 'Experience timeline', org: 'Organizations & volunteering', award: 'Certifications & awards' }

// ---------------- SITE SETTINGS ----------------
export function SettingsView() {
  const [tab, setTab] = useState('profile')
  return (
    <>
      <SubTabs tabs={[['profile', 'Profile'], ['home', 'Home page']]} value={tab} onChange={setTab} />
      {tab === 'profile' ? (
        <SettingsEditor
          settingKey="profile"
          title="Profile"
          note="Name, contact and links used across the site."
          schema={[
            { key: 'name', label: 'Name', type: 'text' },
            { key: 'email', label: 'Email (every “Open a line” link)', type: 'text' },
            { key: 'location', label: 'Location', type: 'text' },
            { key: 'headline', label: 'Headline', type: 'text' },
            { key: 'avatar_url', label: 'Profile photo', type: 'image', folder: 'site' },
            { key: 'resume_url', label: 'Résumé (PDF)', type: 'file', folder: 'site', accept: 'application/pdf' },
            { key: 'links', label: 'Links (footer)', type: 'list', title: (l) => l.label, hint: 'Shown in this order. Use a full https:// address.', of: [
              { key: 'label', label: 'Link name', type: 'text' },
              { key: 'url', label: 'URL', type: 'text', mono: true }
            ] }
          ]}
          prepare={withLinks}
        />
      ) : (
        <SettingsEditor
          settingKey="home"
          title="Home page"
          schema={[
            { key: 'ticker', label: 'LATEST ticker', type: 'strings' },
            { key: 'hero_media_url', label: 'Hero photo (full-bleed)', type: 'image', folder: 'site' },
            { key: 'hero_words', label: 'Words under your name', type: 'strings' },
            { key: 'intro', label: 'Intro (white)', type: 'textarea', rows: 2 },
            { key: 'intro_muted', label: 'Intro, continued (grey)', type: 'textarea', rows: 2 },
            { key: 'stats', label: 'Stats strip', type: 'list', title: (s) => s.value && `${s.value} — ${s.label}`, of: [
              { key: 'value', label: 'Big figure', type: 'text' },
              { key: 'label', label: 'Label', type: 'text' }
            ] }
          ]}
        />
      )}
    </>
  )
}

// ---------------- MEDIA ----------------
const FOLDERS = ['cases', 'reports', 'redacted', 'dispatches', 'about', 'site']

export function MediaView() {
  const [folder, setFolder] = useState('cases')
  const [files, setFiles] = useState(null)
  const [msg, setMsg] = useState('')

  const load = () =>
    supabase.storage
      .from('media')
      .list(folder, { limit: 500, sortBy: { column: 'created_at', order: 'desc' } })
      .then(({ data, error }) => (error ? setMsg(error.message) : setFiles((data || []).filter((f) => f.id))))
  useEffect(() => {
    load()
  }, [folder]) // eslint-disable-line react-hooks/exhaustive-deps

  const url = (name) => supabase.storage.from('media').getPublicUrl(`${folder}/${name}`).data.publicUrl
  const remove = async (name) => {
    if (!confirm(`Delete ${name}? Pages using it will show a broken image. This cannot be undone.`)) return
    const { error } = await supabase.storage.from('media').remove([`${folder}/${name}`])
    setMsg(error ? error.message : `Deleted ${name}`)
    load()
  }

  return (
    <>
      <SubTabs
        tabs={FOLDERS.map((f) => [f, f.toUpperCase()])}
        value={folder}
        onChange={(f) => {
          setFiles(null) // show "Loading…" while the new folder loads
          setFolder(f)
        }}
      />
      <div className="px-4 md:px-8 py-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-4">
          <UploadButton folder={folder} accept={`${IMAGE_TYPES},application/pdf`} label={`Upload to ${folder}`} onUploaded={(_, name) => { setMsg(`Uploaded ${name}`); load() }} />
          {msg && <span className="font-mono text-xs text-fg-4">{msg}</span>}
        </div>
        {!files ? (
          <p className="font-mono text-xs text-fg-5">Loading…</p>
        ) : !files.length ? (
          <p className="font-mono text-xs text-fg-5">No files in {folder}.</p>
        ) : (
          <ul className="m-0 p-0 list-none grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-px bg-line border border-line">
            {files.map((f) => {
              const isImg = /^image\//.test(f.metadata?.mimetype || '')
              return (
                <li key={f.id} className="bg-black flex flex-col">
                  {isImg ? (
                    <img src={url(f.name)} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  ) : (
                    <div className="ph aspect-[4/3] flex items-center justify-center font-mono text-xs text-fg-4">{(f.name.split('.').pop() || 'file').toUpperCase()}</div>
                  )}
                  <div className="p-3 flex flex-col gap-2">
                    <span className="font-mono text-[11px] text-fg-3 break-all">{f.name.replace(/^\d+-/, '')}</span>
                    <span className="font-mono text-[10px] text-fg-5">{Math.ceil((f.metadata?.size || 0) / 1024)} KB</span>
                    <span className="flex gap-1.5">
                      <button type="button" onClick={() => navigator.clipboard.writeText(url(f.name)).then(() => setMsg('Link copied'))} className={`${BTN_GHOST} min-h-9 px-3 text-xs`}>Copy link</button>
                      <button type="button" onClick={() => remove(f.name)} className={`${BTN_GHOST} min-h-9 px-3 text-xs hover:border-red hover:text-red`}>Delete</button>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
