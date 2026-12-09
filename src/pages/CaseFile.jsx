import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCases, TAG_COLORS, toolsOf } from '../lib/data'
import { Footer, Loading, MarkdownLite, Media, SectionHead, Stamp } from '../components/ui'
import { useTitle } from '../lib/settings'
import { NotFound } from './Errors'

const LENS = {
  red: { label: 'ATTACKER VIEW', color: 'var(--tag-red)' },
  blue: { label: 'DEFENDER VIEW', color: 'var(--tag-blue)' }
}

export default function CaseFile() {
  const { slug } = useParams()
  const [cases, setCases] = useState(null)

  useEffect(() => {
    getCases().then(setCases)
  }, [])
  useTitle(cases?.find((c) => c.slug === slug)?.title || (cases ? 'Not found' : 'Case Files'))

  if (!cases) return <Loading />
  const idx = cases.findIndex((c) => c.slug === slug)
  if (idx < 0) return <NotFound title="Case not found" what="case file" />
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
    [
      'TOOLS',
      toolsOf(c).length > 0 && (
        <span className="flex flex-wrap gap-x-3 gap-y-1">
          {toolsOf(c).map((t) => (
            <Link key={t} to={`/cases?tool=${encodeURIComponent(t)}`} className="underline decoration-line-input underline-offset-4 hover:text-red hover:decoration-red" title={`Every case file that used ${t}`}>
              {t}
            </Link>
          ))}
        </span>
      )
    ],
    ['FINDINGS', hasFindings ? `${c.findings.length} · ${[...new Set(c.findings.map((f) => f.severity))].join(', ')}` : '']
  ].filter(([, v]) => v)
  const contents = [
    hasSteps && ['Reconstruction', `#reconstruction`],
    c.description && ['Full write-up', `#write-up`],
    hasFindings && ['Findings', `#findings`],
    c.report_url && ['Full report (PDF)', c.report_url]
  ].filter(Boolean)

  return (
    <section className="px-8 pt-12 pb-10">
      <div className="max-w-[1240px] mx-auto">
        {/* Evidence tape + the report's typed header */}
        <div className="h-2 bg-[repeating-linear-gradient(135deg,#FF3B30_0_14px,#000_14px_28px)]" aria-hidden="true" />
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1.5 py-3 border-b border-line font-mono text-xs tracking-[0.1em] text-fg-4">
          <span>
            CASE NO. <span className="text-white font-bold">{c.case_no}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: TAG_COLORS[c.type] }} aria-hidden="true" />
            {typeLine}
          </span>
          {c.opened && <span>OPENED {c.opened.toUpperCase()}</span>}
        </div>

        <div className="pt-10 flex flex-wrap gap-x-14 gap-y-12 items-start">
          {/* The report */}
          <div className="flex-[999_1_560px] min-w-0">
            <div className="kicker">INVESTIGATION REPORT</div>
            <h1 className="mt-3 mb-0 display text-[clamp(44px,6.5vw,100px)] leading-[0.84] tracking-[-0.05em] break-words">{c.title}</h1>
            {c.status && <Stamp status={c.status} className="mt-7 text-[20px] opacity-90" />}
            <p className="mt-7 mb-0 max-w-[720px] font-mono text-base md:text-lg leading-[1.65] text-fg-2">{c.summary}</p>
            {meta.length > 0 && (
              <dl className="mt-9 mb-0 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-px bg-line border border-line font-mono text-sm">
                {meta.map(([k, v]) => (
                  <div key={k} className="bg-black px-4 py-3.5">
                    <dt className="text-[11px] tracking-[0.12em] text-fg-5">{k}</dt>
                    <dd className="m-0 mt-1.5 text-white">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {/* Clipped evidence + an evidence tag for the contents */}
          <div className="flex-[1_1_300px] max-w-[440px] flex flex-col gap-9 pt-2">
            {c.cover_url && <Exhibit c={c} />}
            {contents.length > 0 && (
              <nav aria-label="Contents" className="relative -rotate-1 bg-sheet text-ink pl-12 pr-5 py-4 font-mono text-[13px] leading-[1.9] [clip-path:polygon(18px_0,100%_0,100%_100%,18px_100%,0_calc(100%-18px),0_18px)]">
                <span className="absolute left-5 top-5 w-3 h-3 rounded-full bg-ink" aria-hidden="true" />
                <b className="tracking-[0.12em]">EVIDENCE INDEX</b>
                {contents.map(([label, href], n) => (
                  <div key={label}>
                    {href.startsWith('#') ? (
                      <Link to={href} className="text-ink hover:underline">0{n + 1} · {label}</Link>
                    ) : (
                      <a href={href} target="_blank" rel="noreferrer" className="text-ink hover:underline">0{n + 1} · {label}</a>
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

// Exhibit A: the cover image, clipped to the file. A cover made from the report PDF opens the PDF.
function Exhibit({ c }) {
  const fromPdf = c.report_url && c.cover_url.includes('/cases/pdf-cover-')
  const figure = (
    <figure className="relative m-0 bg-paper px-2.5 pt-2.5 pb-[38px] rotate-[1.5deg] shadow-[0_14px_30px_rgba(0,0,0,.5)] transition-transform duration-300 group-hover:rotate-0">
      <div className="absolute -top-4 left-7 w-[18px] h-[48px] border-[3px] border-[#8A8F98] rounded-[9px]" aria-hidden="true" />
      <Media src={c.cover_url} alt={`Exhibit A: ${c.title}`} className={`w-full ${fromPdf ? 'aspect-[3/4] object-top' : 'aspect-[4/3]'}`} />
      <figcaption className="absolute bottom-2.5 left-3 right-3 flex justify-between font-mono text-[12px] text-ink">
        <span>EXHIBIT A{fromPdf && ' · REPORT'}</span>
        <span>{fromPdf ? 'OPEN PDF ↗' : c.case_no}</span>
      </figcaption>
    </figure>
  )
  return fromPdf ? (
    <a href={c.report_url} target="_blank" rel="noreferrer" className="group block" aria-label={`Open the full report for ${c.title} (PDF)`}>
      {figure}
    </a>
  ) : (
    figure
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
                style={k === lens ? { background: l.color, color: 'rgb(var(--c-bg))' } : { background: 'transparent', color: 'rgb(var(--c-fg))' }}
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
              style={{ borderTopColor: n <= s ? lc : 'rgb(var(--c-line))' }}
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
          <pre className="m-0 p-5 font-mono text-sm leading-[1.7] text-fg-2 whitespace-pre-wrap overflow-x-auto min-h-[260px]">{cur.code}</pre>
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
