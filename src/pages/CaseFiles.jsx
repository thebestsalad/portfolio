import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCases, sameTool, TAG_COLORS, toolIndex, toolsBrief, toolsOf } from '../lib/data'
import { Footer, Stamp } from '../components/ui'
import EvidenceBoard from '../components/EvidenceBoard'
import { useTitle } from '../lib/settings'

const TYPES = ['RED', 'BLUE', 'DFIR', 'HW', 'BUILD']
const TOOL_LIMIT = 6 // tools shown before "+N MORE"
const TAB_LEFT = ['left-0', 'left-10', 'left-[90px]'] // staggered folder tabs
const toggle = (on) => (on ? 'bg-white text-black' : 'bg-transparent text-white hover:bg-white/10')

export default function CaseFiles() {
  useTitle('Case Files')
  const [cases, setCases] = useState(null)
  const [view, setView] = useState('FOLDERS')
  const [allTools, setAllTools] = useState(false)
  const [params, setParams] = useSearchParams()
  const filter = params.get('type') || 'ALL'
  const tool = params.get('tool') || ''

  useEffect(() => {
    getCases().then(setCases)
  }, [])

  const list = cases || []
  const types = TYPES.filter((t) => list.some((c) => c.type === t)) // only offer filters that match something
  const tools = toolIndex(list)
  // Most-used first; the picked tool stays visible even when it's past the cut.
  const toolsShown = allTools ? tools : tools.filter((x, i) => i < TOOL_LIMIT || (tool && sameTool(x.tool, tool)))
  const shown = list.filter((c) => (filter === 'ALL' || c.type === filter) && (!tool || toolsOf(c).some((t) => sameTool(t, tool))))
  const set = (k, v) => {
    const next = new URLSearchParams(params)
    v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
  }
  const pickTool = (t) => set('tool', tool && sameTool(t, tool) ? '' : t)

  return (
    <>
      <section className="px-8 pt-16 pb-9 flex flex-wrap justify-between items-end gap-8">
        <div>
          <div className="kicker">{list.length} FILES · OPERATIONS, LABS &amp; BUILDS</div>
          <h1 className="mt-3.5 mb-0 display text-[clamp(60px,8.5vw,124px)] leading-[0.82] tracking-[-0.055em]">
            Case
            <br />
            Files
          </h1>
        </div>
        <p className="m-0 flex-[0_1_420px] font-serif text-xl leading-[1.5] text-fg-2">
          Every project is kept like a case: what I was given, what I found or built, how I proved it, and what
          should change. Pull a file to open it.
        </p>
      </section>

      {list.length > 0 && (
        <div className="sticky top-0 z-[5] bg-black border-y border-line px-8 py-3 flex flex-col gap-2.5 font-mono text-xs">
          <div className="flex flex-wrap justify-between gap-3 items-center">
            <div className="flex flex-wrap gap-1.5 tracking-[0.08em]" role="group" aria-label="Filter by type">
              {['ALL', ...types].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set('type', t === 'ALL' ? '' : t)}
                  aria-pressed={t === filter}
                  className={`min-h-10 px-3.5 border border-line-input inline-flex items-center gap-2 cursor-pointer ${toggle(t === filter)}`}
                >
                  {t !== 'ALL' && <span className="w-2 h-2" style={{ background: TAG_COLORS[t] || 'rgb(var(--c-fg))' }} aria-hidden="true" />}
                  {t}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="View">
              {(filter !== 'ALL' || tool) && (
                <button type="button" onClick={() => setParams({}, { replace: true })} className="min-h-10 px-3.5 mr-2 border border-red text-red bg-transparent cursor-pointer hover:bg-red hover:text-black">
                  CLEAR FILTERS ✕
                </button>
              )}
              {['FOLDERS', 'LIST', 'BOARD'].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  aria-pressed={v === view}
                  className={`min-h-10 px-3.5 border border-line-input cursor-pointer ${toggle(v === view)}`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          {tools.length > 0 && (
            <div className="flex items-start gap-3" role="group" aria-label="Filter by tool">
              <span className="shrink-0 leading-9 tracking-[0.12em] text-fg-5">TOOL</span>
              <div className="flex flex-wrap gap-1.5">
                {toolsShown.map(({ tool: t, count }) => (
                  <ToolChip key={t} on={!!tool && sameTool(t, tool)} onClick={() => pickTool(t)}>
                    {t} <span className="opacity-60">{count}</span>
                  </ToolChip>
                ))}
                {tools.length > TOOL_LIMIT && (
                  <button
                    type="button"
                    onClick={() => setAllTools(!allTools)}
                    aria-expanded={allTools}
                    className="min-h-9 px-2.5 font-mono text-[11px] tracking-[0.08em] text-fg-4 bg-transparent border border-dashed border-line-input cursor-pointer hover:text-red hover:border-red"
                  >
                    {allTools ? 'LESS −' : `+${tools.length - toolsShown.length} MORE`}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {cases && list.length === 0 && (
        <section className="mx-8 my-10 border-t border-line pt-10 pb-24">
          <p className="m-0 font-serif italic text-xl text-fg-4">The cabinet is empty for now. Files are being written up.</p>
        </section>
      )}
      {list.length > 0 && shown.length === 0 && (
        <section className="mx-8 my-10 pb-16">
          <p className="m-0 font-serif italic text-xl text-fg-4">
            No case file matches both filters.{' '}
            <button type="button" onClick={() => setParams({}, { replace: true })} className="p-0 bg-transparent border-0 font-[inherit] italic text-white underline underline-offset-4 cursor-pointer hover:text-red">
              Clear them
            </button>
          </p>
        </section>
      )}

      {view === 'FOLDERS' && (
        <section className="px-8 pt-14 pb-10 grid grid-cols-[repeat(auto-fill,minmax(min(380px,100%),1fr))] gap-x-8 gap-y-14">
          {shown.map((c, n) => (
            <Folder key={c.id} c={c} tab={TAB_LEFT[n % 3]} />
          ))}
        </section>
      )}
      {view === 'LIST' && (
        <section className="m-8 border-t border-line">
          {shown.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-x-8 gap-y-3 px-2 py-5 border-b border-line hover:bg-raise">
              <span className="flex-[0_0_72px] font-mono font-bold text-sm">{c.case_no}</span>
              <Link to={`/cases/${c.slug}`} className="story flex-[3_1_340px]">
                <h3 className="m-0 display text-[26px] leading-none tracking-[-0.03em]">{c.title}</h3>
              </Link>
              <span className="flex-[2_1_220px] flex flex-wrap gap-1.5">
                {toolsOf(c).sort((a, b) => (tool ? sameTool(b, tool) - sameTool(a, tool) : 0)).slice(0, 3).map((t) => ( // picked tool first
                  <ToolChip key={t} on={!!tool && sameTool(t, tool)} onClick={() => pickTool(t)}>
                    {t}
                  </ToolChip>
                ))}
                {toolsOf(c).length > 3 && <span className="self-center font-mono text-[11px] text-fg-4">+{toolsOf(c).length - 3}</span>}
              </span>
              <span className="flex-[0_0_80px] font-mono text-[11px] tracking-[0.1em]" style={{ color: TAG_COLORS[c.type] }}>
                ■ {c.type}
              </span>
              <span className={`flex-[0_0_110px] font-mono font-bold text-xs tracking-[0.1em] ${c.status === 'CLOSED' ? 'text-red' : 'text-white'}`}>
                {c.status}
              </span>
            </div>
          ))}
        </section>
      )}
      {view === 'BOARD' && shown.length > 0 && <EvidenceBoard cases={shown} file={(c) => <Folder c={c} tab="left-0" compact />} />}

      <Footer />
    </>
  )
}

const ToolChip = ({ on, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    className={`min-h-9 px-2.5 border font-mono text-[11px] cursor-pointer ${on ? 'bg-red text-black border-red' : 'bg-transparent text-white border-line-input hover:border-red hover:text-red'}`}
  >
    {children}
  </button>
)

// A manila-style folder: tab, a sheet that slides up on hover, and the cover.
function Folder({ c, tab, compact = false }) {
  const ease = 'transition-transform duration-300 ease-out'
  return (
    // Back to front: tab (z-1), sheet (z-2), folder cover (z-3). `isolate` keeps these z's inside the card.
    <Link to={`/cases/${c.slug}`} className="group relative isolate block pt-[34px]">
      <div className={`absolute z-[1] top-0 ${tab} w-[150px] h-10 bg-white text-black rounded-t-[10px] flex items-center justify-between px-3.5 font-mono font-bold text-[15px]`}>
        <span>{c.case_no}</span>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: TAG_COLORS[c.type] }} aria-hidden="true" />
      </div>
      {/* The sheet: tucked inside the cover at rest; on hover it rises in front of the tab. */}
      <div
        className={`absolute z-[2] top-11 left-[10px] right-[10px] h-[96px] bg-sheet px-4 pt-3 font-mono text-xs text-ink shadow-[0_-4px_14px_rgba(0,0,0,.35)] ${ease} group-hover:-translate-y-[58px] group-hover:-rotate-1 group-focus-visible:-translate-y-[58px] group-focus-visible:-rotate-1`}
        aria-hidden="true"
      >
        <div className="flex justify-between items-baseline gap-3 pb-1.5 border-b border-ink/25 font-bold">
          <span className="truncate">RE: {c.title}</span>
          <span className="shrink-0">{c.case_no}</span>
        </div>
        <div className="mt-2 flex flex-col gap-1.5">
          <span className="h-[3px] w-[86%] bg-ink/15" />
          <span className="h-[3px] w-[68%] bg-ink/15" />
        </div>
      </div>
      <div className={`relative z-[3] bg-panel rounded-[0_6px_6px_6px] shadow-[inset_0_0_0_1px_rgb(var(--c-line-strong)),0_14px_30px_rgba(0,0,0,.45)] ${compact ? 'p-[18px] min-h-[240px]' : 'p-[22px] min-h-[300px]'} flex flex-col gap-3.5 ${ease} group-hover:translate-y-1 group-focus-visible:translate-y-1`}>
        <div className="bg-white text-black px-3.5 py-2.5 font-mono text-[13px] leading-[1.6] flex justify-between gap-3">
          <span className="shrink-0 whitespace-nowrap">
            CASE NO. <b>{c.case_no}</b>
            <br />
            TYPE <b>{c.type}</b>
          </span>
          {c.opened && <span className="text-right">OPENED {c.opened}</span>}
        </div>
        <h2 className={`mt-1 mb-0 display ${compact ? 'text-[22px]' : 'text-[26px]'} leading-[0.98] tracking-[-0.03em]`}>{c.title}</h2>
        <p className={`m-0 font-mono text-sm leading-[1.6] text-fg-3 ${compact ? 'line-clamp-4' : ''}`}>{c.summary}</p>
        {c.tools && <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-fg-4 truncate">TOOLS {toolsBrief(c)}</p>}
        <div className="mt-auto flex justify-between items-end gap-3">
          <span className="font-mono text-[11px] tracking-[0.1em] border-b-2 border-white pb-0.5">OPEN FILE →</span>
          <Stamp status={c.status} className="text-[15px]" />
        </div>
      </div>
    </Link>
  )
}
