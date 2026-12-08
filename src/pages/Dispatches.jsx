import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getDispatches, getMatters, formatDate } from '../lib/data'
import { useSettings } from '../lib/settings'
import { Footer, Loading, MarkdownLite, Media, SectionHead } from '../components/ui'

const byline = (d, author) => [`By ${author}`, formatDate(d.published_at), d.read_time].filter(Boolean).join(' · ')

// ---------------- INDEX ----------------
export function DispatchList() {
  const { profile } = useSettings()
  const [items, setItems] = useState(null)

  useEffect(() => {
    getDispatches().then(setItems)
  }, [])

  const list = items || []
  const lead = list.find((d) => d.featured) || list[0]
  const rest = list.filter((d) => d !== lead)

  return (
    <>
      <section className="px-8 pt-16 pb-12 flex flex-wrap justify-between items-end gap-8 border-b-4 border-white">
        <div>
          <div className="kicker">{list.length} STORIES · INVESTIGATIONS, COMMENTARY &amp; FIELD REPORTS</div>
          <h1 className="mt-3.5 mb-0 display text-[clamp(60px,8.5vw,124px)] leading-[0.82] tracking-[-0.055em]">Dispatches</h1>
        </div>
        <p className="m-0 flex-[0_1_420px] font-serif text-xl leading-[1.5] text-fg-2">
          Write-ups from the field, notes from the lab, and commentary from{' '}
          <Link to="/docket" className="underline underline-offset-4">The Docket</Link>.
        </p>
      </section>

      {items && !lead && (
        <section className="px-8 py-24">
          <p className="m-0 font-serif italic text-xl text-fg-4">Nothing filed yet. The first dispatch is being written.</p>
        </section>
      )}

      {lead && (
        <section className="px-8 py-16">
          <Link to={`/dispatches/${lead.slug}`} className="story flex flex-wrap gap-x-12 gap-y-6 items-end">
            <Media src={lead.cover_url} label="[ Illustration ]" className="flex-[999_1_560px] min-w-0 aspect-video" />
            <div className="flex-[1_1_380px] flex flex-col gap-[18px]">
              {lead.kicker && <div className="font-mono text-xs tracking-[0.14em] text-red">{lead.kicker}</div>}
              <h3 className="m-0 font-serif text-[clamp(36px,3.6vw,52px)] leading-none font-medium tracking-[-0.02em]">{lead.title}</h3>
              {lead.deck && <p className="m-0 font-serif text-[21px] leading-[1.5] text-fg-2">{lead.deck}</p>}
              <div className="text-sm text-fg-4">{byline(lead, profile.name)}</div>
            </div>
          </Link>
        </section>
      )}

      {rest.length > 0 && (
        <section className="px-8 pb-[104px]">
          <SectionHead title="All stories" className="mb-0" />
          <ol className="m-0 p-0 list-none">
            {rest.map((d) => (
              <li key={d.id} className="border-b border-line">
                <Link to={`/dispatches/${d.slug}`} className="story flex flex-wrap gap-x-8 gap-y-2 py-7 hover:bg-[#0F0F0F]">
                  <span className="flex-[0_0_120px] font-mono text-xs text-fg-4 pt-1.5">{formatDate(d.published_at)}</span>
                  <span className="flex-[1_1_420px] min-w-0">
                    {d.kicker && <span className="block font-mono text-[11px] tracking-[0.14em] text-red">{d.kicker}</span>}
                    <h3 className="mt-2 mb-0 font-serif text-[28px] leading-[1.12] font-medium">{d.title}</h3>
                    {d.deck && <span className="block mt-2 text-[15px] leading-[1.5] text-[#A8A8A8]">{d.deck}</span>}
                  </span>
                  {d.read_time && <span className="flex-[0_0_auto] font-mono text-xs text-fg-4 pt-1.5">{d.read_time}</span>}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <Footer />
    </>
  )
}

// ---------------- ARTICLE ----------------
export function Dispatch() {
  const { slug } = useParams()
  const { profile } = useSettings()
  const [items, setItems] = useState(null)
  const [matters, setMatters] = useState([])

  useEffect(() => {
    getDispatches().then(setItems)
    getMatters().then(setMatters)
  }, [])

  if (!items) return <Loading />
  const d = items.find((x) => x.slug === slug)
  if (!d) {
    return (
      <>
        <section className="px-8 py-24">
          <div className="kicker">NO RECORD</div>
          <h1 className="display text-section mt-3.5 mb-8">Story not found</h1>
          <Link to="/dispatches" className="font-mono text-xs underline underline-offset-4">← All dispatches</Link>
        </section>
        <Footer />
      </>
    )
  }
  const matter = matters.find((m) => m.slug === d.matter)
  const more = items.filter((x) => x !== d).slice(0, 3)
  const legal = d.docket || d.matter

  return (
    <>
      <article>
        <header className="px-8 pt-16 pb-10 max-w-[960px]">
          <div className="flex flex-wrap gap-x-4 gap-y-2 font-mono text-xs tracking-[0.14em]">
            {d.kicker && <span className="text-red">{d.kicker}</span>}
            {matter && (
              <Link to={`/docket?matter=${matter.slug}`} className="text-fg-4 hover:text-white">
                ON THE DOCKET · {matter.title.toUpperCase()} →
              </Link>
            )}
          </div>
          <h1 className="mt-5 mb-0 font-serif text-[clamp(44px,6vw,84px)] leading-[0.98] font-medium tracking-[-0.025em]">{d.title}</h1>
          {d.deck && <p className="mt-6 mb-0 font-serif italic text-2xl leading-[1.45] text-fg-2">{d.deck}</p>}
          <div className="mt-8 py-3.5 border-y border-line text-sm text-fg-4">{byline(d, profile.name)}</div>
        </header>

        {d.cover_url && (
          <div className="px-8 pb-12">
            <Media src={d.cover_url} alt="" className="w-full max-h-[640px] aspect-video" />
          </div>
        )}

        <div className="px-8 pb-[104px] max-w-[784px]">
          {d.body ? <MarkdownLite text={d.body} /> : <p className="m-0 font-serif italic text-xl text-fg-4">This dispatch is still being written.</p>}
        </div>
      </article>

      {more.length > 0 && (
        <section className="px-8 pb-[104px]">
          <SectionHead
            title="More dispatches"
            size="text-[44px] leading-[0.9] tracking-[-0.045em]"
            className="mb-8"
            action={<Link to="/dispatches" className="font-mono text-xs text-fg-3">All stories →</Link>}
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-px bg-line border border-line">
            {more.map((x) => (
              <Link key={x.id} to={`/dispatches/${x.slug}`} className="story bg-black p-7 flex flex-col gap-3 min-h-[200px] hover:bg-[#0F0F0F]">
                {x.kicker && <span className="font-mono text-[11px] tracking-[0.14em] text-red">{x.kicker}</span>}
                <h3 className="m-0 font-serif text-[26px] leading-[1.15] font-normal">{x.title}</h3>
                <span className="mt-auto font-mono text-[11px] text-fg-4">{formatDate(x.published_at)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Footer note={legal ? 'The Docket is commentary, not legal advice.' : undefined} />
    </>
  )
}
