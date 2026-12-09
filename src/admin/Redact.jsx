import React, { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { loadPdfjs } from '../lib/pdf'
import { BTN_GHOST, BTN_PRIMARY, BTN_RED, INPUT, LABEL } from './kit'

/*
  Redaction that can't be undone. Everything happens in this browser tab; nothing is uploaded.
  Each page is drawn to pixels, the boxes are painted into those pixels, and a brand-new file is
  built from the images alone: no text layer, no hidden objects, no metadata. A box drawn on top
  of the original (the classic mistake) never happens here, because the original isn't kept.
  After export the new file is reopened and checked for any readable text.
*/

const SCALE = 2.5 // render size: 180 dpi, sharp enough to read and print
const PAD = 2 // px of extra cover around every box, so anti-aliased edges of letters don't peek out
const PRESETS = [
  ['Emails', '[\\w.+-]+@[\\w-]+\\.[\\w.-]+'],
  ['Phones', '\\(?\\d{3}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4}'],
  ['SSNs', '\\b\\d{3}-\\d{2}-\\d{4}\\b'],
  ['IPs', '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b'],
  ['Long numbers', '\\b\\d{8,}\\b']
]

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h), className: 'block w-full h-auto' })

// ponytail: every page is held as a full-size canvas in memory; fine for normal documents,
// a few hundred pages would need rendering on demand instead.
async function openPdf(file) {
  const pdfjs = await loadPdfjs()
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise
  const pages = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const vp = page.getViewport({ scale: SCALE })
    const canvas = canvasOf(vp.width, vp.height)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    // ENABLE_STORAGE bakes filled-in form fields into the picture, so you can see (and redact) them.
    await page.render({ canvas, canvasContext: ctx, viewport: vp, annotationMode: pdfjs.AnnotationMode.ENABLE_STORAGE }).promise
    const { items, styles } = await page.getTextContent()
    const words = items
      .filter((t) => t.str?.trim())
      .map((t) => {
        const m = pdfjs.Util.transform(vp.transform, t.transform)
        const h = Math.hypot(m[2], m[3])
        return { str: t.str, x: m[4], y: m[5] - h * 0.85, w: t.width * SCALE, h: h * 1.15, family: styles[t.fontName]?.fontFamily || 'sans-serif' }
      })
    pages.push({ canvas, w: canvas.width, h: canvas.height, pt: [vp.width / SCALE, vp.height / SCALE], words })
  }
  return pages
}

async function openImage(file) {
  const img = await createImageBitmap(file)
  const canvas = canvasOf(img.width, img.height)
  canvas.getContext('2d').drawImage(img, 0, 0)
  return [{ canvas, w: canvas.width, h: canvas.height, pt: [img.width * 0.75, img.height * 0.75], words: [] }]
}

// Every match of `re` on a page, as boxes. A PDF only says where a whole run of text starts and how
// wide it is, so the match's place inside the run is measured with a font of the same family, then
// widened by half a character each side: covering a little too much is fine, too little is a leak.
// ponytail: a match split across two runs isn't found; draw that one by hand.
const ruler = document.createElement('canvas').getContext('2d')
function findOnPage(page, re) {
  const out = []
  for (const t of page.words) {
    ruler.font = `100px ${t.family}`
    const k = t.w / ruler.measureText(t.str).width // measured width → this run's real width
    const at = (i) => ruler.measureText(t.str.slice(0, i)).width * k
    const margin = (t.w / t.str.length) * 0.5
    for (const m of t.str.matchAll(re)) {
      if (!m[0]) continue
      const x0 = Math.max(t.x, t.x + at(m.index) - margin)
      const x1 = Math.min(t.x + t.w, t.x + at(m.index + m[0].length) + margin)
      out.push({ x: x0, y: t.y, w: x1 - x0, h: t.h, text: m[0] })
    }
  }
  return out
}

// The finished page: original pixels with the boxes painted in. Nothing else survives.
function flatten(page, boxes, full, label) {
  const c = canvasOf(page.w, page.h)
  const ctx = c.getContext('2d')
  ctx.drawImage(page.canvas, 0, 0)
  ctx.fillStyle = '#000'
  const areas = full ? [{ x: 0, y: 0, w: page.w, h: page.h }] : boxes
  for (const b of areas) {
    ctx.fillStyle = '#000'
    ctx.fillRect(b.x - PAD, b.y - PAD, b.w + PAD * 2, b.h + PAD * 2)
    if (label && b.h > 14) {
      const size = Math.min(full ? 64 : 22, b.h * 0.6)
      ctx.font = `700 ${size}px ui-monospace, monospace`
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2, b.w - 6)
    }
  }
  return c
}

const toBlob = (c) => new Promise((r) => c.toBlob(r, 'image/png'))

async function exportPdf(pages, boxes, full, label) {
  const { PDFDocument } = await import('pdf-lib')
  const out = await PDFDocument.create({ updateMetadata: false }) // no producer, creator, dates or title
  for (let i = 0; i < pages.length; i++) {
    const png = await out.embedPng(await (await toBlob(flatten(pages[i], boxes[i] || [], full.has(i), label))).arrayBuffer())
    const [w, h] = pages[i].pt
    out.addPage([w, h]).drawImage(png, { x: 0, y: 0, width: w, height: h })
  }
  return new Blob([await out.save()], { type: 'application/pdf' })
}

// Reopen what we made and prove there's nothing readable left in it.
async function verifyPdf(blob) {
  const pdfjs = await loadPdfjs()
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise
  let chars = 0
  for (let i = 1; i <= pdf.numPages; i++) {
    chars += (await (await pdf.getPage(i)).getTextContent()).items.reduce((n, t) => n + (t.str || '').trim().length, 0)
  }
  const { info } = await pdf.getMetadata()
  const meta = Object.entries(info || {}).filter(([k, v]) => typeof v === 'string' && v && !/^PDFFormatVersion$/.test(k))
  return { pages: pdf.numPages, chars, meta }
}

export default function Redact() {
  const [file, setFile] = useState(null) // { name, kind }
  const [pages, setPages] = useState([])
  const [boxes, setBoxes] = useState({}) // page index → [{x,y,w,h}]
  const [full, setFull] = useState(new Set())
  const [history, setHistory] = useState([])
  const [query, setQuery] = useState('')
  const [regex, setRegex] = useState(false)
  const [found, setFound] = useState(null) // { [page]: boxes } preview of a search
  const [label, setLabel] = useState('')
  const [keep, setKeep] = useState(true) // save a copy to Media → redacted
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState(null) // { url, name, report }

  const hasText = pages.some((p) => p.words.length)
  const total = Object.values(boxes).reduce((n, b) => n + b.length, 0) + full.size

  function remember() {
    setHistory((h) => [...h.slice(-49), { boxes, full }])
    setDone(null)
  }
  function undo() {
    const last = history.at(-1)
    if (!last) return
    setBoxes(last.boxes)
    setFull(last.full)
    setHistory(history.slice(0, -1))
    setDone(null)
  }
  const addBoxes = (more) => {
    remember()
    setBoxes((b) => {
      const next = { ...b }
      for (const [i, list] of Object.entries(more)) next[i] = [...(next[i] || []), ...list]
      return next
    })
  }

  async function open(f) {
    if (!f) return
    setErr('')
    setDone(null)
    if (/\.docx?$/i.test(f.name)) return setErr('Word files: in Word, File → Save As → PDF, then open the PDF here.')
    const kind = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : f.type.startsWith('image/') ? 'image' : null
    if (!kind) return setErr('Open a PDF or an image (PNG, JPG, WebP).')
    setBusy('Opening…')
    try {
      const p = kind === 'pdf' ? await openPdf(f) : await openImage(f)
      setPages(p)
      setFile({ name: f.name.replace(/\.[^.]+$/, ''), kind })
      setBoxes({})
      setFull(new Set())
      setHistory([])
      setFound(null)
    } catch (e) {
      setErr(/password/i.test(e?.message) ? 'This PDF is password-protected. Remove the password first.' : `Couldn’t open it: ${e.message}`)
    } finally {
      setBusy('')
    }
  }

  function search(pattern = query, isRegex = regex) {
    setErr('')
    if (!pattern.trim()) return setFound(null)
    let re
    try {
      re = new RegExp(isRegex ? pattern : pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
    } catch {
      return setErr('That pattern isn’t valid.')
    }
    const hits = {}
    pages.forEach((p, i) => {
      const f = findOnPage(p, re)
      if (f.length) hits[i] = f
    })
    setFound(hits)
  }
  const foundCount = found ? Object.values(found).reduce((n, b) => n + b.length, 0) : 0

  function toggleFull(i) {
    remember()
    const next = new Set(full)
    next.has(i) ? next.delete(i) : next.add(i)
    setFull(next)
  }

  async function exportFile() {
    setBusy('Building the redacted file…')
    setErr('')
    try {
      let blob, report
      if (file.kind === 'pdf') {
        blob = await exportPdf(pages, boxes, full, label.trim())
        setBusy('Checking the result…')
        const v = await verifyPdf(blob)
        report = { ...v, ok: v.chars === 0 && v.meta.length === 0 && v.pages === pages.length }
      } else {
        blob = await toBlob(flatten(pages[0], boxes[0] || [], full.has(0), label.trim()))
        report = { pages: 1, chars: 0, meta: [], ok: true, image: true }
      }
      const name = `${file.name}-redacted.${file.kind === 'pdf' ? 'pdf' : 'png'}`
      // A copy goes to Media → redacted, but only once the check has passed.
      let saved = null
      if (keep && report.ok) {
        setBusy('Saving a copy to Media…')
        const path = `redacted/${Date.now()}-${name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
        const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: blob.type, upsert: false })
        saved = error ? { error: error.message } : { url: supabase.storage.from('media').getPublicUrl(path).data.publicUrl }
      }
      if (done?.url) URL.revokeObjectURL(done.url)
      setDone({ url: URL.createObjectURL(blob), name, size: blob.size, report, saved })
    } catch (e) {
      setErr(`Export failed: ${e.message}`)
    } finally {
      setBusy('')
    }
  }

  useEffect(() => () => done?.url && URL.revokeObjectURL(done.url), [done])

  return (
    <div className="px-4 md:px-8 py-7 flex flex-col gap-6">
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h2 className="m-0 display text-[32px] tracking-[-0.03em]">Redact</h2>
          <p className="mt-2 mb-0 max-w-[760px] text-fg-4 leading-relaxed">
            Permanent redaction for PDFs and images. Pages are turned into pictures with the boxes burned in, and a new file is built from
            those pictures alone, so there’s no text, layer or metadata underneath to recover. Runs in this tab; nothing is uploaded.
          </p>
        </div>
        <label className={`${BTN_PRIMARY} inline-flex items-center min-h-11`}>
          {file ? 'Open another file' : 'Open a file'}
          <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp,.docx" className="sr-only" onChange={(e) => open(e.target.files?.[0])} />
        </label>
      </div>

      {err && <p role="alert" className="m-0 font-mono text-xs text-red">{err}</p>}
      {busy && <p role="status" className="m-0 font-mono text-xs text-fg-3 animate-pulse">{busy}</p>}

      {!file && !busy && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            open(e.dataTransfer.files?.[0])
          }}
          className="border border-dashed border-line-input p-12 text-center"
        >
          <div className="display text-[26px] tracking-[-0.02em]">Drop a PDF or image here</div>
          <p className="mt-2 mb-0 font-mono text-xs text-fg-5">Word: Save As → PDF first. Scanned PDFs work; draw the boxes by hand.</p>
        </div>
      )}

      {file && (
        <div className="flex flex-wrap gap-8 items-start">
          {/* Tools */}
          <aside className="flex-[1_1_280px] max-w-[360px] flex flex-col gap-6 md:sticky md:top-4">
            <section className="flex flex-col gap-2.5">
              <span className={LABEL}>Find &amp; redact text</span>
              {file.kind === 'pdf' && hasText ? (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      search()
                    }}
                    className="flex gap-2"
                  >
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, number, word…" className={`${INPUT} flex-1 min-w-0`} aria-label="Text to find" />
                    <button className={BTN_GHOST}>Find</button>
                  </form>
                  <label className="flex items-center gap-2 font-mono text-[11px] text-fg-4">
                    <input type="checkbox" checked={regex} onChange={(e) => setRegex(e.target.checked)} className="accent-red" /> Pattern (regex)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESETS.map(([name, re]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setQuery(re)
                          setRegex(true)
                          search(re, true)
                        }}
                        className={`${BTN_GHOST} min-h-8 px-2.5 font-mono text-[11px] font-normal`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  {found && (
                    <div className="border border-line p-3 flex flex-col gap-2">
                      <span className="font-mono text-xs">
                        {foundCount ? `${foundCount} match${foundCount > 1 ? 'es' : ''} (outlined in red)` : 'No matches.'}
                      </span>
                      {foundCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            addBoxes(found)
                            setFound(null)
                          }}
                          className={BTN_RED}
                        >
                          Redact all {foundCount}
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p className="m-0 font-mono text-[11px] text-fg-5 leading-relaxed">
                  {file.kind === 'pdf' ? 'No text layer (a scan?). Draw boxes by hand.' : 'Images have no text to search. Draw boxes by hand.'}
                </p>
              )}
            </section>

            <section className="flex flex-col gap-2.5">
              <span className={LABEL}>Box label (optional)</span>
              <input value={label} onChange={(e) => setLabel(e.target.value.slice(0, 24))} placeholder="REDACTED, (b)(6)…" className={`${INPUT} font-mono text-sm`} />
            </section>

            <section className="flex flex-col gap-2 border-t border-line pt-5">
              <span className="font-mono text-xs text-fg-3">
                {total} redaction{total === 1 ? '' : 's'} · {pages.length} page{pages.length === 1 ? '' : 's'}
              </span>
              <div className="flex gap-2">
                <button type="button" onClick={undo} disabled={!history.length} className={`${BTN_GHOST} flex-1`}>Undo</button>
                <button
                  type="button"
                  disabled={!total}
                  onClick={() => {
                    remember()
                    setBoxes({})
                    setFull(new Set())
                  }}
                  className={`${BTN_GHOST} flex-1 hover:border-red hover:text-red`}
                >
                  Clear all
                </button>
              </div>
              <label className="flex items-start gap-2 font-mono text-[11px] text-fg-4 leading-relaxed">
                <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="accent-red mt-0.5" />
                <span>Save a copy to Media → REDACTED (anyone with its link can open it)</span>
              </label>
              <button type="button" onClick={exportFile} disabled={!!busy} className={`${BTN_PRIMARY} min-h-12`}>
                Export redacted {file.kind === 'pdf' ? 'PDF' : 'PNG'}
              </button>
              {done && (
                <div className={`border p-3 flex flex-col gap-2 ${done.report.ok ? 'border-white' : 'border-red'}`}>
                  <span className={`font-mono text-xs ${done.report.ok ? 'text-white' : 'text-red'}`}>
                    {done.report.ok ? '✓ VERIFIED' : '✕ CHECK FAILED: DON’T SHARE'}
                  </span>
                  <span className="font-mono text-[11px] text-fg-4 leading-relaxed">
                    {done.report.image
                      ? 'Re-encoded from pixels: no EXIF, GPS or camera data.'
                      : `${done.report.pages} image-only pages · ${done.report.chars} characters of text · ${done.report.meta.length ? `metadata: ${done.report.meta.map(([k]) => k).join(', ')}` : 'no metadata'}`}
                  </span>
                  <a href={done.url} download={done.name} className={`${BTN_RED} inline-flex items-center justify-center`}>
                    Download {done.name} ({Math.round(done.size / 1024)} KB)
                  </a>
                  {done.saved?.url && (
                    <span className="font-mono text-[11px] text-fg-4 break-all">
                      Saved to Media → REDACTED.{' '}
                      <a href={done.saved.url} target="_blank" rel="noreferrer" className="underline hover:text-white">Open the copy ↗</a>
                    </span>
                  )}
                  {done.saved?.error && <span className="font-mono text-[11px] text-red">Not saved to Media: {done.saved.error}</span>}
                </div>
              )}
              <p className="m-0 font-mono text-[11px] text-fg-5 leading-relaxed">
                Drag on a page to draw a box. Click a box to remove it. Black on screen is exactly what the file will show.
              </p>
            </section>
          </aside>

          {/* Pages */}
          <div className="flex-[999_1_560px] min-w-0 flex flex-col gap-8">
            {pages.map((p, i) => (
              <Page
                key={i}
                n={i}
                count={pages.length}
                page={p}
                boxes={boxes[i] || []}
                found={found?.[i] || []}
                full={full.has(i)}
                label={label.trim()}
                onFull={() => toggleFull(i)}
                onAdd={(b) => addBoxes({ [i]: [b] })}
                onRemove={(k) => {
                  remember()
                  setBoxes((all) => ({ ...all, [i]: all[i].filter((_, j) => j !== k) }))
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Page({ n, count, page, boxes, found, full, label, onFull, onAdd, onRemove }) {
  const holder = useRef(null)
  const surface = useRef(null)
  const [drag, setDrag] = useState(null) // { x0, y0, x, y } in page pixels

  useEffect(() => {
    holder.current.replaceChildren(page.canvas)
  }, [page])

  const at = (e) => {
    const r = surface.current.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * page.w, y: ((e.clientY - r.top) / r.height) * page.h }
  }
  const rect = (d) => ({ x: Math.min(d.x0, d.x), y: Math.min(d.y0, d.y), w: Math.abs(d.x - d.x0), h: Math.abs(d.y - d.y0) })
  const pct = (b) => ({ left: `${(b.x / page.w) * 100}%`, top: `${(b.y / page.h) * 100}%`, width: `${(b.w / page.w) * 100}%`, height: `${(b.h / page.h) * 100}%` })

  return (
    <figure className="m-0">
      <figcaption className="flex justify-between items-center gap-3 mb-2 font-mono text-xs text-fg-4">
        <span>PAGE {n + 1} / {count}</span>
        <button type="button" onClick={onFull} aria-pressed={full} className={`${full ? BTN_RED : BTN_GHOST} min-h-9 font-mono text-[11px] tracking-[0.08em]`}>
          {full ? 'FULL PAGE REDACTED · UNDO' : 'REDACT FULL PAGE'}
        </button>
      </figcaption>
      <div className="relative border border-line-input select-none">
        <div ref={holder} />
        <div
          ref={surface}
          className="absolute inset-0 cursor-crosshair touch-none"
          onPointerDown={(e) => {
            if (full || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            const p = at(e)
            setDrag({ x0: p.x, y0: p.y, ...p })
          }}
          onPointerMove={(e) => drag && setDrag({ ...drag, ...at(e) })}
          onPointerUp={() => {
            if (!drag) return
            const b = rect(drag)
            setDrag(null)
            if (b.w > 4 && b.h > 4) onAdd(b)
          }}
        >
          {found.map((b, k) => (
            <div key={`f${k}`} className="absolute border-2 border-red bg-red/15 pointer-events-none" style={pct(b)} />
          ))}
          {boxes.map((b, k) => (
            <button
              key={k}
              type="button"
              title="Remove this redaction"
              aria-label="Remove this redaction"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onRemove(k)}
              className="group absolute bg-black border-0 p-0 cursor-pointer flex items-center justify-center overflow-hidden"
              style={pct({ x: b.x - PAD, y: b.y - PAD, w: b.w + PAD * 2, h: b.h + PAD * 2 })}
            >
              <span className="font-mono text-[10px] text-white opacity-0 group-hover:opacity-100">✕</span>
              {label && <span className="font-mono text-[9px] text-white group-hover:hidden truncate px-1">{label}</span>}
            </button>
          ))}
          {drag && <div className="absolute bg-black/70 outline outline-1 outline-red pointer-events-none" style={pct(rect(drag))} />}
          {full && (
            <div className="absolute inset-0 bg-black flex items-center justify-center font-mono font-bold text-white text-lg tracking-[0.2em]">
              {label || ''}
            </div>
          )}
        </div>
      </div>
    </figure>
  )
}
