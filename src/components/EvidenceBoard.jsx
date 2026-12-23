import React, { useEffect, useRef, useState } from 'react'
import { sameTool, toolsBrief, toolsOf } from '../lib/data'

/*
  Case files pinned on a board, joined by red string wherever two share a tool (from each case's
  Tools field). Pick a file to light up its connections. Positions are a loose grid with a fixed
  jitter, so the board looks hand-pinned but never moves between visits.
*/

const INK = { RED: '#C4261D', BLUE: '#1F6FB2', HW: '#6B46C1', DFIR: '#A15C00', BUILD: '#1C7A47' } // tag colours dark enough for paper
const ROW = 230 // board px per row
const W = 1000 // board width in SVG units (x is a percentage of this)

const shared = (a, b) => toolsOf(a).filter((t) => toolsOf(b).some((u) => sameTool(t, u)))

// `file` renders the picked case as a folder (the Case Files page passes its Folder).
export default function EvidenceBoard({ cases, file }) {
  const [selId, setSelId] = useState(null)
  const narrow = useNarrow()
  const aside = useRef(null)
  // On a phone the folder opens below the board: bring it into view.
  const setSel = (id) => {
    setSelId(id)
    if (narrow && id) setTimeout(() => aside.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }
  const cols = narrow ? 1 : Math.min(4, cases.length)
  const rows = Math.ceil(cases.length / cols)
  const row = narrow ? 190 : ROW
  const height = rows * row + 40

  // ponytail: n² pairs; fine for dozens of case files.
  const pins = cases.map((c, i) => ({
    c,
    // Cards are 190px. Desktop: a loose grid kept on the board at its 720px minimum. Phone: one zig-zag column.
    x: narrow ? 500 + (i % 2 ? 1 : -1) * 90 + (((i * 37) % 5) - 2) * 15 : Math.min(865, Math.max(135, ((i % cols) + 0.5) * (W / cols) + (((i * 37) % 7) - 3) * 12)),
    y: Math.floor(i / cols) * row + row / 2 + 20 + (((i * 53) % 5) - 2) * (narrow ? 6 : 14),
    r: ((i * 29) % 7) - 3
  }))
  const sel = pins.find((p) => p.c.id === selId)
  const links = sel ? pins.filter((p) => p !== sel && shared(p.c, sel.c).length) : []

  let hot = ''
  let dim = ''
  pins.forEach((a, i) =>
    pins.slice(i + 1).forEach((b) => {
      if (!shared(a.c, b.c).length) return
      const seg = `M${a.x} ${a.y}L${b.x} ${b.y}`
      if (sel && (a === sel || b === sel)) hot += seg
      else dim += seg
    })
  )

  return (
    <section className="px-5 md:px-8 pt-10 pb-16 flex flex-wrap gap-6 items-start">
      <div className="flex-[999_1_720px] min-w-0 overflow-x-auto border border-line">
        <div
          className="relative md:min-w-[720px] bg-well [background-image:radial-gradient(rgb(var(--c-line))_1px,transparent_1px)] [background-size:22px_22px]"
          style={{ height }}
        >
          <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden="true">
            {dim && <path d={dim} fill="none" className="stroke-line-input" strokeWidth="1.5" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />}
            {hot && <path d={hot} fill="none" className="stroke-red" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />}
          </svg>
          {pins.map((p) => {
            const on = p === sel
            const lit = !sel || on || links.includes(p)
            return (
              <button
                key={p.c.id}
                type="button"
                onClick={() => setSel(on ? null : p.c.id)}
                aria-pressed={on}
                className="absolute w-[min(190px,62%)] pt-4 pb-3.5 px-3.5 bg-sheet text-ink border-0 text-left cursor-pointer flex flex-col gap-1.5 shadow-[0_10px_22px_rgba(0,0,0,.55)] transition duration-200 hover:shadow-[0_0_0_2px_#FF3B30,0_14px_28px_rgba(0,0,0,.6)]"
                style={{
                  left: `${p.x / 10}%`,
                  top: p.y,
                  transform: `translate(-50%, -50%) rotate(${p.r}deg)${on ? ' scale(1.06)' : ''}`,
                  opacity: lit ? 1 : 0.32,
                  zIndex: on ? 2 : 1
                }}
              >
                <span className="absolute -top-[7px] left-1/2 -ml-[7px] w-3.5 h-3.5 rounded-full bg-red shadow-[0_2px_4px_rgba(0,0,0,.5)]" aria-hidden="true" />
                <span className="flex justify-between font-mono text-[11px] font-bold tracking-[0.08em]">
                  <span>{p.c.case_no}</span>
                  <span style={{ color: INK[p.c.type] }}>■ {p.c.type}</span>
                </span>
                <span className="display text-[17px] leading-[1.05] tracking-[-0.02em]">{p.c.title}</span>
                {p.c.tools && <span className="font-mono text-[10px] text-ink/70">{toolsBrief(p.c, 2)}</span>}
              </button>
            )
          })}
        </div>
      </div>

      <aside ref={aside} className="flex-[1_1_340px] min-w-0 flex flex-col gap-4 scroll-mt-4" aria-live="polite">
        {sel ? (
          <>
            <div key={sel.c.id} className="menu-item">
              {file(sel.c)}
            </div>
            <div className="border border-line p-5 flex flex-col">
              <div className="kicker mb-2">CONNECTED BY RED STRING</div>
              {links.length ? (
                links.map((p) => (
                  <button
                    key={p.c.id}
                    type="button"
                    onClick={() => setSel(p.c.id)}
                    className="flex justify-between gap-3 py-2.5 border-0 border-b border-line-soft last:border-b-0 bg-transparent text-white text-left text-[15px] cursor-pointer hover:text-red"
                  >
                    <span>
                      <b>{p.c.case_no}</b> {p.c.title}
                    </span>
                    <span className="font-mono text-[11px] text-red text-right">{shared(p.c, sel.c).join(' · ')}</span>
                  </button>
                ))
              ) : (
                <p className="m-0 font-serif italic text-lg text-fg-4">A lone file: no tool in common with the others yet.</p>
              )}
            </div>
          </>
        ) : (
          <div className="border border-white p-6 flex flex-col gap-4 min-h-[280px]">
            <div className="kicker">NOTHING PULLED YET</div>
            <p className="m-0 font-serif text-[22px] leading-[1.45] text-fg-2">
              Pick a file on the board. Its folder opens here, and the string lights up every case that shares a tool with it.
            </p>
          </div>
        )}
      </aside>
    </section>
  )
}

// True below Tailwind's md breakpoint, kept in step with the window.
function useNarrow() {
  const query = '(max-width: 767px)'
  const [narrow, setNarrow] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const on = () => setNarrow(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return narrow
}
