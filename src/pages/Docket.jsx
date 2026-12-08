import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getDispatches, getMatters, formatDate } from '../lib/data'
import { useSettings, useTitle } from '../lib/settings'
import { Footer, Media, SectionHead, Ticker } from '../components/ui'

const RULINGS = [
  ['ADMIT', 'Admit'],
  ['EXCLUDE', 'Exclude'],
  ['MORE', 'Need foundation']
]
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const STORE = 'docket-rulings' // visitor's own rulings, kept in their browser only

export default function Docket() {
  useTitle('The Docket')
  const { profile, docket = {} } = useSettings()
  const [matters, setMatters] = useState([])
  const [filings, setFilings] = useState([])
  const [params, setParams] = useSearchParams()

  useEffect(() => {
    getMatters().then(setMatters)
    getDispatches().then((all) => setFilings(all.filter((d) => d.docket || d.matter)))
  }, [])

  const matter = matters.find((m) => m.slug === params.get('matter')) || matters[0]
  const mine = filings.filter((d) => matter && d.matter === matter.slug)
  const lead = mine.find((d) => d.featured) || mine[0]
  const rest = filings.filter((d) => d !== lead)

  return (
    <>
      {docket.show_ticker !== false && <Ticker label="IN SESSION" items={docket.ticker} />}

      <section className="px-8 pt-14 pb-12 border-b-4 border-white">
        <div className="kicker">A DIGITAL EVIDENCE DESK BY {profile.name.toUpperCase()}</div>
        <h1 className="mt-3.5 mb-0 display text-[clamp(60px,9vw,132px)] leading-[0.82] tracking-[-0.055em]">The Docket</h1>
        <p className="mt-6 mb-0 font-serif italic text-2xl text-fg-2 max-w-[760px]">
          {docket.tagline || 'Courtroom coverage of digital evidence — where forensics meets the Federal Rules, and machines are asked to testify.'}
        </p>
      </section>

      {matter && (
        <Matter
          matter={matter}
          matters={matters}
          lead={lead}
          author={profile.name}
          pick={(slug) => setParams(slug === matters[0].slug ? {} : { matter: slug }, { replace: true })}
        />
      )}

      {docket.hypotheticals?.length > 0 && <Bench cases={docket.hypotheticals} />}

      {rest.length > 0 && (
        <section id="filings" className="px-8 pt-[88px] pb-[104px]">
          <SectionHead
            title="Filings"
            className="mb-8"
            action={<span className="font-mono text-xs text-fg-4">Explainers, case analyses &amp; commentary</span>}
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-px bg-line border border-line">
            {rest.map((f) => (
              <Link key={f.id} to={`/dispatches/${f.slug}`} className="story bg-black p-7 flex flex-col gap-3 min-h-[220px] hover:bg-[#0F0F0F]">
                {f.kicker && <span className="font-mono text-[11px] tracking-[0.14em] text-red">{f.kicker}</span>}
                <h3 className="m-0 font-serif text-[26px] leading-[1.15] font-normal">{f.title}</h3>
                <span className="mt-auto font-mono text-[11px] text-fg-4">
                  {[matters.find((m) => m.slug === f.matter)?.title, formatDate(f.published_at)].filter(Boolean).join(' · ')}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!matter && !rest.length && !docket.hypotheticals?.length && (
        <section className="px-8 py-24">
          <p className="m-0 font-serif italic text-xl text-fg-4">The court is not in session yet.</p>
        </section>
      )}

      <Footer note="The Docket is commentary, not legal advice." />
    </>
  )
}

function Matter({ matter: m, matters, lead, author, pick }) {
  return (
    <section className="px-8 py-16 border-b border-line">
      {matters.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-8 font-mono text-xs" role="group" aria-label="Matters on the docket">
          {matters.map((x) => (
            <button
              key={x.slug}
              type="button"
              onClick={() => pick(x.slug)}
              aria-pressed={x === m}
              className={`min-h-11 px-4 border border-line-input tracking-[0.08em] uppercase cursor-pointer ${x === m ? 'bg-white text-black' : 'bg-transparent text-white hover:bg-white/10'}`}
            >
              {x.title}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-12">
        <div className="flex-[999_1_600px] min-w-0 flex flex-col gap-[22px]">
          <div className="border border-white px-7 py-[26px] flex flex-wrap gap-6 font-serif">
            <div className="flex-[3_1_280px] sm:border-r border-line-input sm:pr-6 text-xl leading-[1.35]">
              {m.caption}
              {m.subcaption && (
                <>
                  <br />
                  <span className="italic">{m.subcaption}</span>
                </>
              )}
            </div>
            <dl className="m-0 flex-[2_1_200px] font-mono text-xs leading-loose text-fg-3">
              {(m.details || []).filter((d) => d.value).map((d) => (
                <div key={d.label}>
                  <dt className="inline">{d.label} · </dt>
                  <dd className="inline m-0">{d.value}</dd>
                </div>
              ))}
              {m.status && (
                <div>
                  <dt className="inline">STATUS · </dt>
                  <dd className="inline m-0 text-red">{m.status}</dd>
                </div>
              )}
            </dl>
          </div>

          {lead && (
            <Link to={`/dispatches/${lead.slug}`} className="story flex flex-col gap-[22px]">
              <Media src={lead.cover_url} label="[ Courtroom-sketch style illustration ]" className="aspect-[16/8] w-full" />
              {lead.kicker && <div className="font-mono text-xs tracking-[0.14em] text-red">LEAD · {lead.kicker}</div>}
              <h3 className="m-0 font-serif text-[42px] leading-none font-medium tracking-[-0.02em]">{lead.title}</h3>
              {lead.deck && <p className="m-0 font-serif text-[21px] leading-[1.5] text-fg-2 max-w-[760px]">{lead.deck}</p>}
              <div className="text-sm text-fg-4">
                {[`By ${author}`, formatDate(lead.published_at), lead.read_time].filter(Boolean).join(' · ')}
              </div>
            </Link>
          )}
        </div>

        {m.timeline?.length > 0 && (
          <aside className="flex-[1_1_340px]">
            <div className="kicker pb-3.5 border-b border-line">PROCEEDINGS · {m.title.toUpperCase()}</div>
            <ol className="m-0 p-0 list-none">
              {m.timeline.map((t, n) => (
                <li key={n} className="flex gap-[18px] py-[18px] border-b border-line-soft">
                  <span className={`flex-[0_0_96px] font-mono text-xs pt-[3px] ${t.highlight ? 'text-red' : 'text-fg-4'}`}>{t.date}</span>
                  <span className="text-[17px] leading-[1.4]">{t.text}</span>
                </li>
              ))}
            </ol>
            {m.status_as_of && <p className="mt-4 mb-0 font-serif italic text-[15px] text-fg-5">Status as of {m.status_as_of}.</p>}
          </aside>
        )}
      </div>
    </section>
  )
}

function Bench({ cases }) {
  const [i, setI] = useState(0)
  const [picks, setPicks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORE)) || {}
    } catch {
      return {}
    }
  })
  const ex = cases[Math.min(i, cases.length - 1)]
  const pick = picks[ex.caption] // keyed by caption so edits to the list don't misattribute old rulings
  const matches = (c) => picks[c.caption] === c.key || (c.key === 'MORE' && picks[c.caption] === 'EXCLUDE')
  const score = cases.filter(matches).length

  const rule = (k) => {
    const next = { ...picks, [ex.caption]: k }
    setPicks(next)
    try {
      localStorage.setItem(STORE, JSON.stringify(next))
    } catch {
      /* private mode: rulings just won't persist */
    }
  }

  return (
    <section id="bench" className="px-8 py-[88px] border-b border-line scroll-mt-4">
      <div className="flex flex-wrap justify-between items-end gap-6 mb-10">
        <div>
          <div className="kicker">INTERACTIVE · HYPOTHETICAL CASES</div>
          <h2 className="mt-3.5 mb-0 display text-section">You be the judge.</h2>
        </div>
        <div className="flex flex-wrap gap-2 font-mono text-xs" role="group" aria-label="Exhibits">
          {cases.map((c, n) => (
            <button
              key={c.caption}
              type="button"
              onClick={() => setI(n)}
              aria-pressed={n === i}
              aria-label={`Exhibit ${n + 1}`}
              className={`min-w-14 min-h-11 border border-line-input cursor-pointer ${n === i ? 'bg-white text-black' : 'bg-transparent text-white hover:bg-white/10'}`}
            >
              {ROMAN[n] || n + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-px bg-line border border-line">
        <div className="flex-[999_1_560px] min-w-0 bg-black p-9 flex flex-col gap-5">
          <div className="font-mono text-xs tracking-[0.12em] text-fg-4">{ex.caption}</div>
          <div className="font-serif text-[30px] leading-[1.3]">{ex.facts}</div>
          <div className="font-mono text-xs tracking-[0.12em] text-fg-4 mt-2">YOUR RULING</div>
          <div className="flex flex-wrap gap-2.5">
            {RULINGS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => rule(k)}
                aria-pressed={pick === k}
                className={`min-h-[52px] px-[22px] border border-white text-base font-extrabold tracking-[0.04em] uppercase cursor-pointer hover:bg-white hover:text-black ${pick === k ? 'bg-white text-black' : 'bg-transparent text-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className={`flex-[1_1_380px] p-9 flex flex-col gap-3.5 ${pick ? 'bg-white text-black' : 'bg-well text-white'}`} aria-live="polite">
          {pick ? (
            <>
              <div className="font-mono text-xs tracking-[0.14em] text-red-ink">
                {matches(ex) ? 'YOUR RULING MATCHES' : 'A COURT WOULD LIKELY DIFFER'}
              </div>
              <div className="display text-[30px] leading-none tracking-[-0.03em]">Likely: {ex.answer}</div>
              <p className="m-0 font-serif text-[19px] leading-[1.5]">{ex.why}</p>
              <p className="m-0 font-mono text-[11px] text-[#555]">Analysis, not legal advice.</p>
            </>
          ) : (
            <>
              <div className="font-mono text-xs tracking-[0.14em] text-fg-5">THE COURT AWAITS</div>
              <p className="m-0 font-serif italic text-xl leading-[1.5] text-fg-4">
                Rule on the exhibit to see how a court would likely analyze it — and why.
              </p>
            </>
          )}
        </div>
      </div>
      <div className="mt-4 font-mono text-xs text-fg-4">
        RECORD · {score} of {cases.length} matched the likely outcome
      </div>
    </section>
  )
}
