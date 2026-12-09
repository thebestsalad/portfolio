// After `vite build`: give every page its own HTML file so GitHub Pages serves
// /about, /cases/<slug>… with "200 OK" and the right title, and 404.html for
// everything else (the app then shows its 404 page). Each file is index.html
// with a per-page <title> and description; the app takes over once it loads.
// ponytail: titles and descriptions only, no rendered body. Add real prerendering
// if search snippets ever matter more than this.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const DIST = new URL('../dist/', import.meta.url)
const SITE = 'Cesar K. Diab'
const html = readFileSync(new URL('index.html', DIST), 'utf8')
const DOMAIN = `https://${readFileSync(new URL('../public/CNAME', import.meta.url), 'utf8').trim()}`
const paths = ['/']
const snap = JSON.parse(readFileSync(new URL('../src/lib/snapshot.json', import.meta.url), 'utf8'))

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const strip = (s = '') => String(s).replace(/\s*\[[^\]]*\]/g, '').trim() // writing prompts never go public

function page(path, title, description) {
  let out = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title ? `${title} · ${SITE}` : SITE)}</title>`)
  if (description) out = out.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(strip(description).slice(0, 300))}$2`)
  // /about → about.html (Pages serves it at /about); /cases/x → cases/x.html
  const file = new URL(`${path.replace(/^\//, '')}.html`, DIST)
  mkdirSync(dirname(file.pathname), { recursive: true })
  writeFileSync(file, out)
  paths.push(path)
}

const PAGES = [
  ['/cases', 'Case Files', 'Case files in digital forensics, offensive security and builds: what happened, how it was found, and what to fix.'],
  ['/dispatches', 'Dispatches', 'Investigations, commentary and field reports.'],
  ['/docket', 'The Docket', 'Courtroom coverage of digital evidence: where forensics meets the Federal Rules.'],
  ['/about', 'About', ''],
  ['/privacy', 'Privacy & terms', '']
]
for (const p of PAGES) page(...p)

const published = (rows = []) => rows.filter((r) => r.published && r.slug)
for (const c of published(snap.labs)) page(`/cases/${c.slug}`, c.title, c.summary)
for (const d of published(snap.dispatches)) page(`/dispatches/${d.slug}`, d.title, d.deck)

// Search engines: every public page. The Desk isn't listed (and its address returns 404).
writeFileSync(
  new URL('sitemap.xml', DIST),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${DOMAIN}${p}</loc></url>`).join('\n')}\n</urlset>\n`
)
writeFileSync(new URL('robots.txt', DIST), `User-agent: *\nAllow: /\nDisallow: /evidence/\nSitemap: ${DOMAIN}/sitemap.xml\n`)

writeFileSync(new URL('404.html', DIST), html.replace(/<title>[^<]*<\/title>/, `<title>Not found · ${SITE}</title>`))

console.log(`[prerender] ${PAGES.length} pages, ${published(snap.labs).length} case files, ${published(snap.dispatches).length} dispatches, 404.html, sitemap.xml`)
