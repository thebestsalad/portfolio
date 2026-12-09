import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCases, getCertifications, getExperience, clean, toolIndex } from '../lib/data'
import { useSettings, useTitle } from '../lib/settings'
import { ContactBlock, Media, SectionHead } from '../components/ui'

const LANGS = [
  ['EN', 'ENGLISH', 'English'],
  ['AR', 'العربية', 'Arabic'],
  ['FR', 'FRANÇAIS', 'French']
]
const SMALL_HEAD = 'text-[44px] leading-[0.9] tracking-[-0.045em]'

export default function About() {
  useTitle('About')
  const { profile, about = {} } = useSettings()
  const [exp, setExp] = useState([])
  const [certs, setCerts] = useState([])
  const [cases, setCases] = useState([])

  useEffect(() => {
    getExperience().then(setExp)
    getCases().then(setCases)
    getCertifications().then(setCerts)
  }, [])

  const of = (kind) => exp.filter((e) => (e.kind || 'work') === kind)
  const credentials = toCredentials(certs, of('award'))

  const story = (about.story || []).map(clean).filter(Boolean)
  const offClock = (about.off_clock || []).filter((o) => clean(o.label))

  return (
    <>
      <Greeting profile={profile} about={about} />

      {story.length > 0 && (
        <section className="px-8 pb-[104px]">
          <div className="flex flex-wrap gap-12 border-t-4 border-white pt-[18px]">
            <div className="flex-[1_1_280px]">
              <h2 className={`m-0 display ${SMALL_HEAD}`}>
                The
                <br />
                story
              </h2>
            </div>
            <div className="flex-[999_1_640px] min-w-0 max-w-[820px] font-serif text-[22px] leading-[1.6] text-fg-2 flex flex-col gap-[22px]">
              {story.map((p, n) => (
                <p key={n} className={`m-0 ${n === 0 ? 'text-[30px] leading-[1.45] text-white' : ''}`}>{p}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      <Timeline
        rows={of('work')}
        action={
          profile.resume_url && (
            <a href={profile.resume_url} target="_blank" rel="noreferrer" className="font-mono text-xs text-fg-3 hover:text-white">
              Download résumé (PDF) →
            </a>
          )
        }
      />

      <Education edu={about.education} />

      <Toolkit tools={toolIndex(cases)} />

      {credentials.length > 0 && (
        <section id="credentials" className="px-8 pb-[104px]">
          <SectionHead title="Certifications & awards" size={SMALL_HEAD} className="mb-8" />
          <ul className="m-0 p-0 list-none grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] border-t border-l border-line">
            {credentials.map((c, n) => (
              <li key={n} className="p-6 flex flex-col gap-2 border-r border-b border-line">
                <span className={`font-mono text-xs tracking-[0.08em] ${tone(c.when)}`}>{c.when}</span>
                <span className="text-xl font-extrabold tracking-[-0.01em] leading-tight">{c.title}</span>
                {c.issuer && <span className="text-fg-4">{c.issuer}</span>}
                {c.detail && <span className="mt-1 font-serif text-[17px] leading-[1.5] text-fg-3">{c.detail}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {of('org').length > 0 && (
        <section id="organizations" className="px-8 pb-[104px]">
          <SectionHead title="Organizations & volunteering" size={SMALL_HEAD} className="mb-8" />
          <ol className="m-0 p-0 list-none border-t border-line">
            {of('org').map((r) => (
              <li key={r.id} className="flex flex-wrap gap-x-8 gap-y-2 py-[26px] border-b border-line">
                <span className={`flex-[0_0_160px] font-mono text-xs ${tone(r.dates)}`}>{clean(r.dates)}</span>
                <div className="flex-[1_1_420px]">
                  <span className="block text-[26px] font-extrabold tracking-[-0.02em]">{r.role}</span>
                  <span className="block mt-1 text-fg-4">{r.org}</span>
                  <Details e={r} className="mt-2" />
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {offClock.length > 0 && (
        <section className="px-8 pb-[104px]">
          <SectionHead title="Off the clock" size={SMALL_HEAD} className="mb-8" />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-px bg-line border border-line">
            {offClock.map((o, n) => (
              <figure key={n} className="m-0 bg-black flex flex-col">
                <Media src={o.image_url} alt={clean(o.label)} label="[ photo ]" className="aspect-[4/3] w-full" />
                <figcaption className="p-5 text-xl font-bold">{clean(o.label)}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <ContactBlock label="Say hello" />
    </>
  )
}

function Greeting({ profile, about }) {
  const [lang, setLang] = useState('EN')
  const greetings = about.greetings || { EN: `Hi, I’m ${profile.name.split(' ')[0]}.` }
  const offered = LANGS.filter(([k]) => greetings[k])
  const level = (about.languages || []).find((l) => l.name === LANGS.find(([k]) => k === lang)[2])?.level
  const portrait = about.portrait_url || profile.avatar_url

  return (
    <section className="px-8 pt-16 pb-[88px] flex flex-wrap gap-12 items-end">
      <div className="flex-[999_1_640px] min-w-0">
        <div className="kicker">PROFILE{profile.location && ` · ${profile.location.toUpperCase()}`}</div>
        {lang === 'AR' ? (
          <h1 dir="rtl" lang="ar" className="mt-[18px] mb-0 font-arabic text-[clamp(48px,6.5vw,96px)] leading-[1.05] font-bold text-left">
            {greetings.AR}
          </h1>
        ) : (
          <h1 lang={lang.toLowerCase()} className="mt-[18px] mb-0 display text-[clamp(48px,6.5vw,96px)] leading-[0.86] tracking-[-0.05em]">
            {greetings[lang]}
          </h1>
        )}
        {offered.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 mt-8">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Greeting language">
              {offered.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  lang={k.toLowerCase()}
                  onClick={() => setLang(k)}
                  aria-pressed={k === lang}
                  className={`min-h-12 px-5 border border-white text-[13px] tracking-[0.08em] cursor-pointer ${k === 'AR' ? 'font-arabic text-[15px]' : 'font-mono'} ${k === lang ? 'bg-white text-black' : 'bg-transparent text-white hover:bg-white/10'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {level && <span className="ml-2 font-serif italic text-[17px] text-fg-4">{level}</span>}
          </div>
        )}
      </div>
      <Media
        src={portrait}
        alt={profile.name}
        label="[ Portrait — candid, real light ]"
        className="flex-[1_1_360px] max-w-[460px] w-full aspect-[4/5]"
      />
    </section>
  )
}

const tone = (when = '') => (/in progress/i.test(when) ? 'text-[color:var(--tag-build)]' : /now|present/i.test(when) ? 'text-red' : 'text-fg-4')
const detail = (e) => clean(e.description) || (e.bullets || []).map(clean).filter(Boolean).join(' · ')
const points = (e) => (e.bullets || []).map(clean).filter(Boolean)

// One line always visible; bullet points behind "Read more". With no line, the bullets show directly.
function Details({ e, className = '' }) {
  const line = clean(e.description)
  const list = points(e)
  const ul = (
    <ul className="m-0 mt-3 pl-5 list-disc marker:text-fg-5 flex flex-col gap-1.5 font-serif text-lg leading-[1.5] text-fg-3">
      {list.map((b, n) => <li key={n}>{b}</li>)}
    </ul>
  )
  return (
    <div className={`max-w-[760px] ${className}`}>
      {line && <p className="m-0 font-serif text-lg leading-[1.55] text-fg-3">{line}</p>}
      {list.length > 0 &&
        (line ? (
          <details className="group mt-2">
            <summary className="inline-flex min-h-10 items-center cursor-pointer list-none [&::-webkit-details-marker]:hidden font-mono text-xs tracking-[0.08em] text-fg-3 hover:text-white">
              <span className="group-open:hidden">+ READ MORE</span>
              <span className="hidden group-open:inline">− LESS</span>
            </summary>
            {ul}
          </details>
        ) : (
          ul
        ))}
    </div>
  )
}

// Work history, newest first, on a vertical rail. A current role gets a red node.
function Timeline({ rows, action }) {
  if (!rows.length) return null
  return (
    <section id="path" className="px-8 pb-[104px]">
      <SectionHead title="Experience" size={SMALL_HEAD} className="mb-10" action={action} />
      <ol className="m-0 p-0 list-none">
        {rows.map((r, n) => {
          const now = /now|present/i.test(r.dates || '')
          const first = n === 0
          const last = n === rows.length - 1
          return (
            <li key={r.id} className="grid grid-cols-[28px_1fr] sm:grid-cols-[150px_28px_1fr] gap-x-5 sm:gap-x-7">
              <span className={`hidden sm:block pt-[5px] text-right font-mono text-xs ${tone(r.dates)}`}>{clean(r.dates)}</span>
              <span className="relative" aria-hidden="true">
                <span className={`absolute left-1/2 -translate-x-1/2 w-px bg-line-strong ${first ? 'top-[11px]' : 'top-0'} ${last ? 'h-[11px]' : 'bottom-0'}`} />
                <span className={`absolute left-1/2 -translate-x-1/2 top-[4px] w-[15px] h-[15px] rounded-full border-2 ${now ? 'bg-red border-red' : 'bg-black border-white'}`} />
              </span>
              <div className={last ? '' : 'pb-14'}>
                <span className={`sm:hidden block mb-1.5 font-mono text-xs ${tone(r.dates)}`}>{clean(r.dates)}</span>
                <h3 className="m-0 text-[26px] leading-[1.1] font-extrabold tracking-[-0.02em]">{r.role}</h3>
                <div className="mt-1.5 text-fg-4">{r.org}</div>
                <Details e={r} className="mt-3" />
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

// Degree, school and GPA, with focus and coursework when filled in.
function Education({ edu }) {
  if (!edu?.degree) return null
  const coursework = (edu.coursework || []).map(clean).filter(Boolean)
  return (
    <section id="education" className="px-8 pb-[104px]">
      <SectionHead title="Education" size={SMALL_HEAD} className="mb-8" />
      <div className="flex flex-wrap gap-x-8 gap-y-6 py-[26px] border-y border-line">
        <span className="flex-[0_0_160px] font-mono text-xs text-fg-4 pt-2">{edu.grad && `→ ${edu.grad.toUpperCase()}`}</span>
        <div className="flex-[999_1_420px] min-w-0">
          <h3 className="m-0 text-[32px] leading-[1.05] font-extrabold tracking-[-0.02em]">{edu.degree}</h3>
          <div className="mt-1.5 text-lg text-fg-4">{edu.school}</div>
          {clean(edu.focus) && <p className="mt-3 mb-0 font-serif text-xl text-fg-2">{clean(edu.focus)}</p>}
          {coursework.length > 0 && (
            <>
              <div className="kicker mt-7 mb-3">RELEVANT COURSEWORK</div>
              <ul className="m-0 p-0 list-none flex flex-wrap gap-2">
                {coursework.map((c) => (
                  <li key={c} className="px-3 py-1.5 border border-line-strong font-mono text-xs text-fg-2">{c}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        {edu.gpa && (
          <div className="flex-[0_0_auto] text-right">
            <div className="text-[64px] leading-none font-black tracking-[-0.04em]">{edu.gpa}</div>
            <div className="mt-2 font-mono text-xs text-fg-4">GPA</div>
          </div>
        )}
      </div>
    </section>
  )
}

// Certifications, then awards filed under Path.
function toCredentials(certs = [], awards = []) {
  const out = []
  for (const c of certs) {
    out.push({
      when: c.status === 'In progress' ? 'IN PROGRESS' : c.issued || 'CERTIFIED',
      title: c.title,
      issuer: c.issuer,
      detail: clean(c.description)
    })
  }
  for (const a of awards) out.push({ when: clean(a.dates), title: a.role, issuer: a.org, detail: detail(a) })
  return out
}

// Tools from the published case files, each linking to the cases that used it: skills with proof.
function Toolkit({ tools }) {
  if (!tools.length) return null
  return (
    <section id="toolkit" className="px-8 pb-[104px] scroll-mt-4">
      <SectionHead
        title="Toolkit"
        kicker="SKILLS, WITH PROOF"
        size={SMALL_HEAD}
        className="mb-8"
        action={<span className="font-mono text-xs text-fg-4">Each one opens the case files that used it</span>}
      />
      <ul className="m-0 p-0 list-none grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] border-t border-l border-line">
        {tools.map(({ tool, count }) => (
          <li key={tool} className="border-r border-b border-line">
            <Link to={`/cases?tool=${encodeURIComponent(tool)}`} className="group h-full min-h-[64px] flex justify-between items-center gap-3 px-5 bg-black hover:bg-white hover:text-black">
              <span className="text-[17px] font-semibold">{tool}</span>
              <span className="font-mono text-[11px] text-red group-hover:text-black">
                {count} case file{count > 1 ? 's' : ''} →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
