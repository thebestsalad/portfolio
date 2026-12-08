import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCases, TAG_COLORS } from '../lib/data'
import { Footer, Loading, MarkdownLite, Media, SectionHead } from '../components/ui'

const LENS = {
  red: { label: 'ATTACKER VIEW', color: '#FF3B30' },
  blue: { label: 'DEFENDER VIEW', color: '#5AB0FF' }
}

export default function CaseFile() {
  const { slug } = useParams()
  const [cases, setCases] = useState(null)

  useEffect(() => {
    getCases().then(setCases)
  }, [])

  if (!cases) return <Loading />
  const idx = cases.findIndex((c) => c.slug === slug)
  if (idx < 0) {
    return (
      <>
        <section className="px-8 py-24">
          <div className="kicker">NO RECORD</div>
          <h1 className="display text-section mt-3.5 mb-8">File not found</h1>
          <Link to="/cases" className="font-mono text-xs underline underline-offset-4">← All case files</Link>
        </section>
        <Footer />
      </>
    )
  }
  const c = cases[idx]
  const next = cases.length > 1 ? cases[(idx + 1) % cases.length] : null
  const steps = c.steps || []
  const findings = c.findings || []

  return (
    <>
      <Dossier c={c} hasSteps={steps.length > 0} hasFindings={findings.length > 0} />
      {steps.length > 0 && <Reconstruction steps={steps} />}
      {c.description && (
        <section id="write-up" className="px-8 pb-[88px] flex flex-wrap gap-12 scroll-mt-4">
          <div className="flex-[1_1_300px]">
            <div className="kicker">THE FULL FILE</div>
            <h2 className="mt-2.5 mb-0 display text-[44px] leading-[0.9] tracking-[-0.045em]">Full write-up</h2>
          </div>
          <div className="flex-[999_1_620px] min-w-0 border-t border-line pt-7">
            <div className="max-w-[784px]">
              <MarkdownLite text={c.description} />
            </div>
          </div>
        </section>
      )}
      {(findings.length > 0 || c.report_url || next) && <Findings findings={findings} report={c.report_url} next={next} />}
      <Footer />
    </>
  )
}

function Dossier({ c, hasSteps, hasFindings }) {
  const typeLine = [c.type, ...(c.tags || [])].join(' / ').toUpperCase()
  const meta = [
    ['ROLE', c.role],
    ['TARGET', c.target],
    ['TOOLS', c.tools],
    ['FINDINGS', hasFindings ? `${c.findings.length} · ${[...new Set(c.findings.map((f) => f.severity))].join(', ')}` : '']
  ].filter(([, v]) => v)
  const contents = [
    hasSteps && ['Reconstruction', `#reconstruction`],
    c.description && ['Full write-up', `#write-up`],
    hasFindings && ['Findings', `#findings`],
    c.report_url && ['Full report (PDF)', c.report_url]
  ].filter(Boolean)

  return (
    <section className="px-8 pt-14 pb-6">
      <div className="relative pt-10 max-w-[1240px] mx-auto">
        <div className="absolute z-[1] top-0 left-0 w-[220px] h-12 bg-white rounded-t-xl flex items-center justify-between px-[18px] font-mono font-bold text-lg text-black">
          <span>{c.case_no}</span>
          <span className="w-3 h-3 rounded-full" style={{ background: TAG_COLORS[c.type] }} aria-hidden="true" />
        </div>
        <div className="bg-panel rounded-[0_8px_8px_8px] shadow-[inset_0_0_0_1px_#333] p-[clamp(16px,3vw,36px)] flex flex-wrap gap-8 items-start">
          {/* The report sheet */}
          <div className="relative flex-[999_1_560px] min-w-0 bg-white text-black px-[clamp(20px,3.5vw,44px)] pt-10 pb-[100px] shadow-[0_10px_24px_rgba(0,0,0,.25)]">
            <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 font-mono text-sm tracking-[0.06em] border-b-2 border-black pb-3">
              <span>CASE FILE {c.case_no}</span>
              <span>TYPE: {typeLine}</span>
              {c.opened && <span>OPENED: {c.opened}</span>}
            </div>
            <h1 className="mt-7 mb-0 display text-[clamp(48px,6.5vw,100px)] leading-[0.84] tracking-[-0.05em] break-words">{c.title}</h1>
            <p className="mt-6 mb-0 max-w-[680px] font-mono text-lg leading-[1.6]">{c.summary}</p>
            {meta.length > 0 && (
              <dl className="mt-7 mb-0 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] border-t border-dashed border-fg-4 font-mono text-sm">
                {meta.map(([k, v]) => (
                  <div key={k} className="pt-3 pr-3">
                    <dt className="text-[#6B6B6B]">{k}</dt>
                    <dd className="m-0 font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <span className={`stamp absolute right-9 bottom-[30px] text-[26px] opacity-90 border-4 px-4 py-1.5 tracking-[0.14em] ${c.status === 'CLOSED' ? 'text-red' : 'text-black'}`}>
              {c.status}
            </span>
          </div>

          {/* Exhibit + contents */}
          <div className="flex-[1_1_300px] flex flex-col gap-5">
            <figure className="relative m-0 bg-white px-2.5 pt-2.5 pb-[34px] shadow-[0_10px_22px_rgba(0,0,0,.3)]">
              <div className="absolute -top-3.5 left-[30px] w-[18px] h-[46px] border-[3px] border-[#8A8F98] rounded-[9px]" aria-hidden="true" />
              <Media src={c.cover_url} alt={`Exhibit A: ${c.title}`} label="[ EXHIBIT A ]" className="aspect-[4/3] w-full text-[11px]" />
              <figcaption className="absolute bottom-2 left-3 font-mono text-[13px] text-black">EXHIBIT A</figcaption>
            </figure>
            {contents.length > 0 && (
              <nav aria-label="Contents" className="bg-white text-black px-[18px] py-4 font-mono text-[13px] leading-[1.8]">
                <b>CONTENTS</b>
                {contents.map(([label, href], n) => (
                  <div key={label}>
                    {href.startsWith('#') ? (
                      <Link to={href} className="text-black hover:underline">0{n + 1} {label}</Link>
                    ) : (
                      <a href={href} target="_blank" rel="noreferrer" className="text-black hover:underline">0{n + 1} {label}</a>
                    )}
                  </div>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function Reconstruction({ steps }) {
  const [s, setS] = useState(0)
  const [lens, setLens] = useState('red')
  const cur = steps[s][lens] || {}
  const lc = LENS[lens].color

  return (
    <section id="reconstruction" className="px-8 py-[88px] scroll-mt-4">
      <SectionHead
        kicker="INTERACTIVE · STEP THROUGH THE CASE"
        title="Reconstruction"
        className="mb-8"
        action={
          <div className="flex border border-white" role="group" aria-label="Point of view">
            {Object.entries(LENS).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setLens(k)}
                aria-pressed={k === lens}
                className="min-h-12 px-5 border-0 font-mono text-xs font-medium tracking-[0.1em] cursor-pointer"
                style={k === lens ? { background: l.color, color: '#000' } : { background: 'transparent', color: '#fff' }}
              >
                {l.label}
              </button>
            ))}
          </div>
        }
      />

      <ol className="m-0 p-0 list-none grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-px bg-line border border-line">
        {steps.map((st, n) => (
          <li key={n}>
            <button
              type="button"
              onClick={() => setS(n)}
              aria-current={n === s ? 'step' : undefined}
              className={`w-full h-full min-h-[72px] px-4 py-3 text-left border-0 border-t-[3px] flex flex-col gap-1 cursor-pointer ${n === s ? 'bg-white text-black' : n < s ? 'bg-black text-white' : 'bg-black text-fg-5'}`}
              style={{ borderTopColor: n <= s ? lc : '#262626' }}
            >
              <span className="font-mono text-[11px] tracking-[0.1em] opacity-70">{String(n + 1).padStart(2, '0')}</span>
              <span className="text-[15px] font-bold tracking-[0.02em]">{st.phase}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-px bg-line border border-line border-t-0">
        <div className="flex-[1_1_440px] min-w-0 bg-black p-8 flex flex-col gap-4" aria-live="polite">
          <div className="font-mono text-xs tracking-[0.12em]" style={{ color: lc }}>
            {LENS[lens].label} · STEP {s + 1} OF {steps.length}
          </div>
          <h3 className="m-0 display text-[30px] leading-none tracking-[-0.035em]">{cur.title}</h3>
          <p className="m-0 font-serif text-xl leading-[1.55] text-fg-2">{cur.text}</p>
          <div className="mt-auto flex gap-2 pt-4">
            <button type="button" onClick={() => setS(Math.max(0, s - 1))} disabled={s === 0} className="min-h-12 px-5 bg-transparent text-white border border-line-input font-mono text-xs cursor-pointer disabled:opacity-40 disabled:cursor-default">
              ← PREV
            </button>
            <button type="button" onClick={() => setS(Math.min(steps.length - 1, s + 1))} disabled={s === steps.length - 1} className="min-h-12 px-5 bg-white text-black border-0 font-mono text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-default">
              NEXT →
            </button>
          </div>
        </div>
        <div className="flex-[1_1_480px] min-w-0 bg-well flex flex-col">
          <div className="flex justify-between px-4 py-3 border-b border-line-soft font-mono text-[11px] text-fg-5 tracking-[0.08em]">
            <span>{cur.pane}</span>
            <span style={{ color: lc }} aria-hidden="true">●</span>
          </div>
          <pre className="m-0 p-5 font-mono text-sm leading-[1.7] text-[#D8D8D8] whitespace-pre-wrap overflow-x-auto min-h-[260px]">{cur.code}</pre>
        </div>
      </div>
      <p className="mt-3.5 mb-0 font-mono text-[11px] text-fg-5">Payloads are redacted on the public site. Full detail lives in the report.</p>
    </section>
  )
}

function Findings({ findings, report, next }) {
  return (
    <section id="findings" className="px-8 pb-[88px] flex flex-wrap gap-12 scroll-mt-4">
      <div className="flex-[1_1_300px]">
        <div className="kicker">FINDINGS</div>
        <h2 className="mt-2.5 mb-0 display text-[44px] leading-[0.9] tracking-[-0.045em]">What I proved</h2>
      </div>
      <div className="flex-[999_1_620px] min-w-0 border-t border-line">
        {findings.map((f, n) => (
          <div key={n} className="flex flex-wrap gap-x-6 gap-y-2 py-6 border-b border-line">
            <span className="flex-[0_0_110px] font-mono text-xs text-red">{f.severity}</span>
            <span className="flex-[1_1_360px]">
              <span className="block text-[22px] font-bold">{f.title}</span>
              {f.impact && <span className="block mt-1.5 font-serif text-lg text-fg-3">{f.impact}</span>}
            </span>
          </div>
        ))}
        <div className="flex flex-wrap gap-3 pt-7">
          {report && (
            <a href={report} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[52px] px-6 bg-white text-black font-bold hover:opacity-80">
              Read the full report (PDF) →
            </a>
          )}
          {next && (
            <Link to={`/cases/${next.slug}`} className="inline-flex items-center min-h-[52px] px-6 border border-white font-bold hover:bg-white/10">
              Next case: {next.title} →
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
