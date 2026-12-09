import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCases, getDispatches, formatDate, clean, TAG_COLORS } from '../lib/data'
import { useSettings, useTitle } from '../lib/settings'
import { Ticker, SectionHead, ContactBlock, Stamp, Media } from '../components/ui'
import Terminal from '../components/Terminal'

const mono = 'font-mono'

export default function Home() {
  useTitle()
  const { profile, home = {}, briefings = {} } = useSettings()
  const [cases, setCases] = useState([])
  const [dispatches, setDispatches] = useState([])

  useEffect(() => {
    getCases().then(setCases)
    getDispatches().then(setDispatches)
  }, [])

  const [first, ...rest] = profile.name.split(' ')

  return (
    <>
      <Ticker label="LATEST" items={home.ticker} />
      <Hero first={first} rest={rest.join(' ')} media={home.hero_media_url} words={home.hero_words} cases={cases} />

      {home.intro && (
        <section className="px-8 py-[104px] max-w-[1200px] mx-auto">
          <p className="m-0 text-[clamp(26px,2.8vw,40px)] leading-[1.08] font-semibold tracking-[-0.03em]">
            {home.intro} {home.intro_muted && <span className="text-fg-5">{home.intro_muted}</span>}
          </p>
        </section>
      )}

      {cases.length > 0 && <CaseBrowser cases={cases} />}
      {dispatches.length > 0 && <Dispatches items={dispatches} author={profile.name} />}
      {briefings.roles?.length > 0 && <Briefing roles={briefings.roles} email={profile.email} />}

      {home.stats?.length > 0 && (
        <section className="px-8 py-[88px] grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-8 border-t border-line">
          {home.stats.map((s, i) => (
            <div key={i}>
              <div className="text-[52px] font-black tracking-[-0.04em]">{s.value}</div>
              <div className="text-fg-4 text-[15px] mt-1">{s.label}</div>
            </div>
          ))}
        </section>
      )}

      <ContactBlock />
    </>
  )
}

function Hero({ first, rest, media, words = [], cases }) {
  const { profile } = useSettings()
  return (
    <section className="px-5 md:px-8 pt-6">
      {/* With a photo it fills the box; without one the box is an evidence board (dot grid), not a placeholder. */}
      <div
        className={`relative min-h-[600px] flex flex-col justify-between gap-12 p-5 md:p-10 box-border overflow-hidden border border-line ${
          media ? '' : 'bg-well [background-image:radial-gradient(rgb(var(--c-line-strong))_1px,transparent_1px)] [background-size:24px_24px]'
        }`}
      >
        {media && <Media src={media} className="absolute inset-0 w-full h-full" />}
        <div className="relative flex flex-wrap justify-between gap-x-8 gap-y-2 font-mono text-[11px] tracking-[0.14em] text-fg-4 border-b border-line pb-4">
          <span>
            <span className="text-red">●</span> FILE · {profile.name.toUpperCase()}
          </span>
          <span>{[profile.headline, profile.location].filter(Boolean).join(' · ').toUpperCase()}</span>
        </div>
        <div className="relative">
          <div className="flex flex-wrap gap-10 items-end justify-between">
            <h1 className="m-0 display text-hero">
              {first}
              <br />
              {rest}
            </h1>
            <Terminal cases={cases} />
          </div>
          {words.length > 0 && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 md:gap-12 mt-8 text-xl font-medium">
              {words.map((w, i) => (
                <span key={w} className={i === words.length - 1 ? 'text-red' : ''}>
                  {w}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function CaseBrowser({ cases }) {
  const [i, setI] = useState(0)
  const sel = cases[i]
  return (
    <section id="cases" className="px-5 md:px-8 pb-[104px]">
      <SectionHead
        title="Case Files"
        action={<Link to="/cases" className={`${mono} text-xs text-fg-3`}>All case files →</Link>}
      />
      <div className="flex flex-wrap gap-px bg-line border border-line">
        <div className="flex-[1_1_420px] bg-black flex flex-col">
          {cases.map((c, n) => {
            const on = n === i
            return (
              <button
                key={c.id}
                type="button"
                onMouseEnter={() => setI(n)}
                onFocus={() => setI(n)}
                onClick={() => setI(n)}
                aria-pressed={on}
                className={`min-h-[76px] flex items-center gap-5 px-6 border-0 border-b border-line-soft text-left cursor-pointer ${on ? 'bg-white text-black' : 'bg-black text-white'}`}
              >
                <span className={`${mono} text-xs w-16 ${on ? 'text-black/60' : 'text-fg-5'}`}>{c.case_no}</span>
                <span className="flex-1 text-[21px] font-bold tracking-[-0.01em]">{c.title}</span>
                <span className={`${mono} text-[11px] tracking-[0.1em]`} style={{ color: on ? undefined : TAG_COLORS[c.type] }}>{c.type}</span>
              </button>
            )
          })}
        </div>

        <div className="flex-[999_1_560px] min-w-0 bg-black px-3 pt-5 pb-5 md:px-7 md:pt-7 md:pb-8">
          <div className="relative pt-[34px]">
            <div className={`absolute z-[1] top-0 left-0 w-[180px] h-10 bg-white rounded-t-[10px] flex items-center px-4 ${mono} font-bold text-[15px] text-black`}>{sel.case_no}</div>
            <div className="absolute top-[18px] left-[22px] right-[22px] h-20 bg-sheet" />
            <div className="relative bg-panel rounded-[0_6px_6px_6px] p-4 md:p-7 flex flex-col gap-[18px] shadow-[inset_0_0_0_1px_rgb(var(--c-line-strong))]">
              <div className="flex flex-wrap gap-5 items-start">
                {sel.cover_url && (
                  <div className="flex-[1_1_220px] aspect-[16/9] md:aspect-[4/3] bg-paper p-2 shadow-[0_6px_14px_rgba(0,0,0,.25)]">
                    <Media src={sel.cover_url} alt="" className={`w-full h-full ${sel.cover_url.includes('/cases/pdf-cover-') ? 'object-top' : ''}`} />
                  </div>
                )}
                <div className={`flex-[1_1_240px] bg-white text-black px-4 md:px-[18px] py-4 ${mono} text-[13px] md:text-sm leading-[1.7]`}>
                  <div>CASE NO. <b>{sel.case_no}</b></div>
                  <div>TYPE&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<b style={{ color: sel.type === 'RED' ? 'var(--red-on-inverse)' : undefined }}>{sel.type}</b></div>
                  {sel.tools && <div>TOOLS&nbsp;&nbsp;&nbsp;&nbsp;{sel.tools}</div>}
                  {sel.opened && <div>OPENED&nbsp;&nbsp;&nbsp;{sel.opened}</div>}
                </div>
              </div>
              <h3 className="m-0 display text-[clamp(26px,2.4vw,36px)] leading-[0.98] tracking-[-0.035em]">{sel.title}</h3>
              <p className={`m-0 ${mono} text-[15px] leading-[1.6] text-fg-3 max-md:line-clamp-5`}>{sel.summary}</p>
              <div className="flex flex-wrap justify-between items-center gap-4">
                <Link to={`/cases/${sel.slug}`} className="inline-flex items-center min-h-12 px-[22px] bg-white text-black font-bold hover:opacity-80">
                  Open case file →
                </Link>
                <Stamp status={sel.status} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Dispatches({ items, author }) {
  const lead = items.find((d) => d.featured) || items[0]
  const side = items.filter((d) => d !== lead).slice(0, 3)
  const byline = [`By ${author}`, formatDate(lead.published_at), lead.read_time].filter(Boolean).join(' · ')
  return (
    <section id="dispatches" className="px-8 pb-[104px]">
      <SectionHead
        title="Dispatches"
        action={
          <Link to="/dispatches" className={`${mono} text-xs text-fg-4`}>
            Investigations, commentary &amp; field reports · All stories →
          </Link>
        }
      />
      <div className="flex flex-wrap gap-12">
        <Link to={`/dispatches/${lead.slug}`} className="story flex-[999_1_620px] min-w-0 flex flex-col gap-[18px]">
          <Media src={lead.cover_url} label="[ Illustration ]" className="aspect-video w-full" />
          {lead.kicker && <div className={`${mono} text-xs tracking-[0.14em] text-red`}>{lead.kicker}</div>}
          <h3 className="m-0 font-serif text-[42px] leading-none font-medium tracking-[-0.02em]">{lead.title}</h3>
          {lead.deck && <p className="m-0 font-serif text-[21px] leading-[1.5] text-fg-2 max-w-[720px]">{lead.deck}</p>}
          <div className="text-sm text-fg-4">{byline}</div>
        </Link>
        {side.length > 0 && (
          <div className="flex-[1_1_340px] flex flex-col">
            {side.map((s) => (
              <Link key={s.id} to={`/dispatches/${s.slug}`} className="story block py-[22px] border-t border-line">
                {s.kicker && <div className={`${mono} text-[11px] tracking-[0.14em] text-red`}>{s.kicker}</div>}
                <h3 className="mt-2.5 mb-2 font-serif text-[28px] leading-[1.12] font-medium">{s.title}</h3>
                {s.deck && <p className="m-0 text-[15px] leading-[1.5] text-fg-3">{s.deck}</p>}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function Briefing({ roles, email }) {
  const [r, setR] = useState(0)
  const brief = roles[r]
  return (
    <section id="briefing" className="px-8 py-[104px] border-t border-line">
      <div className="flex flex-wrap justify-between items-end gap-6 mb-10">
        <div>
          <div className="kicker">BRIEFING</div>
          <h2 className="mt-3.5 mb-0 display text-section">Who’s reading?</h2>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Who's reading?">
          {roles.map((role, n) => (
            <button
              key={role.label}
              type="button"
              onClick={() => setR(n)}
              aria-pressed={n === r}
              className={`min-h-[52px] px-[22px] border border-white text-base font-extrabold tracking-[0.03em] uppercase cursor-pointer ${n === r ? 'bg-white text-black' : 'bg-transparent text-white hover:bg-white/10'}`}
            >
              {role.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-px bg-line border border-line">
        {brief.points.map((p, n) => (
          <div key={n} className="bg-black p-8 min-h-[200px] flex flex-col gap-3.5">
            <span className={`${mono} text-xs text-red`}>{String(n + 1).padStart(2, '0')}</span>
            <span className="text-[26px] leading-[1.15] font-bold tracking-[-0.02em]">{p.head}</span>
            <span className="font-serif text-lg leading-[1.5] text-fg-3">{clean(p.body)}</span>
          </div>
        ))}
      </div>
      <div className="mt-px bg-white text-black px-8 py-6 flex flex-wrap gap-4 justify-between items-center">
        <span className="text-[22px] font-extrabold tracking-[-0.02em]">{brief.cta}</span>
        <a
          href={`mailto:${email}?subject=${encodeURIComponent(brief.button)}`}
          className="inline-flex items-center min-h-12 px-[22px] bg-black text-white font-bold hover:opacity-80"
        >
          {brief.button} →
        </a>
      </div>
    </section>
  )
}
