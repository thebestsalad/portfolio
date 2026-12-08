// Copies the site's published content from Supabase into src/lib/snapshot.json.
// The site falls back to that file when Supabase is unreachable, and it doubles
// as a backup in git. Reads with the anon key, so RLS limits it to public rows.
// Never fails: if Supabase is down, the existing snapshot is kept.
// Usage: node --env-file-if-exists=.env scripts/snapshot.mjs
import { writeFileSync } from 'node:fs'

const OUT = new URL('../src/lib/snapshot.json', import.meta.url)
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY

// snapshot key -> REST query
const TABLES = {
  settings: 'site_settings?select=key,value',
  labs: 'labs?select=*&order=case_no',
  categories: 'lab_categories?select=*&order=sort',
  experience: 'experience?select=*&order=sort',
  certifications: 'certifications?select=*&order=sort',
  recommendations: 'recommendations?select=*&order=sort',
  dispatches: 'dispatches?select=*&order=published_at.desc.nullslast',
  matters: 'docket_matters?select=*&order=featured.desc,sort'
}

async function main() {
  if (!url || !key) return console.warn('[snapshot] Supabase env not set, keeping existing snapshot')
  const out = {}
  for (const [name, query] of Object.entries(TABLES)) {
    const res = await fetch(`${url}/rest/v1/${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15000)
    })
    if (res.status === 404) continue // table not created yet (migration not run)
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`)
    const rows = await res.json()
    if (rows.length) out[name] = rows // empty tables keep falling back to the seed
  }
  writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n')
  console.log('[snapshot] wrote', Object.entries(out).map(([k, v]) => `${k}:${v.length}`).join(' '))
}

main().catch((e) => console.warn('[snapshot] failed, keeping existing snapshot:', e.message))
