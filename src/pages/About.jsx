import React, { useEffect, useState } from 'react'
import { getCertifications, getExperience, clean } from '../lib/data'
import { useSettings } from '../lib/settings'
import { ContactBlock, Media, SectionHead } from '../components/ui'

const LANGS = [
  ['EN', 'ENGLISH', 'English'],
  ['AR', 'العربية', 'Arabic'],
  ['FR', 'FRANÇAIS', 'French']
]
const SMALL_HEAD = 'text-[44px] leading-[0.9] tracking-[-0.045em]'

export default function About() {
  const { profile, about = {} } = useSettings()
  const [path, setPath] = useState([])

  useEffect(() => {
    Promise.all([getExperience(), getCertifications()]).then(([exp, certs]) => setPath(toPath(exp, certs, about.education)))
  }, [about.education])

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
            <div className="flex-[999_1_640px] min-w-0 max-w-[820px] font-serif text-[22px] leading-[1.6] text-[#D8D8D8] flex flex-col gap-[22px]">
              {story.map((p, n) => (
                <p key={n} className={`m-0 ${n === 0 ? 'text-[30px] leading-[1.45] text-white' : ''}`}>{p}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {path.length > 0 && (
        <section id="path" className="px-8 pb-[104px]">
          <SectionHead
            title="Path"
            size={SMALL_HEAD}
            className="mb-8"
            action={
              profile.resume_url && (
                <a href={profile.resume_url} target="_blank" rel="noreferrer" className="font-mono text-xs text-fg-3 hover:text-white">
                  Download résumé (PDF) →
                </a>
              )
            }
          />
          <ol className="m-0 p-0 list-none border-t border-line">
            {path.map((r, n) => (
              <li key={n} className="flex flex-wrap gap-x-8 gap-y-2 py-[26px] border-b border-line">
                <span className={`flex-[0_0_160px] font-mono text-xs ${r.tone}`}>{r.when}</span>
                <span className="flex-[1_1_420px]">
                  <span className="block text-[26px] font-extrabold tracking-[-0.02em]">{r.title}</span>
                  {r.detail && <span className="block mt-1.5 font-serif text-lg text-fg-3">{r.detail}</span>}
                </span>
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

// Experience, then certifications, then education, as one timeline.
function toPath(exp = [], certs = [], edu) {
  const tone = (when) =>
    /in progress/i.test(when) ? 'text-[#3DDC84]' : /now|present/i.test(when) ? 'text-red' : 'text-fg-4'
  const rows = exp.map((e) => ({
    when: clean(e.dates) || '—',
    title: e.role && e.org && !e.role.includes(e.org) ? `${e.role}, ${e.org}` : e.role || e.org,
    detail: clean(e.description) || (e.bullets || []).join(' · ')
  }))
  for (const c of certs) {
    rows.push({
      when: c.status === 'In progress' ? 'IN PROGRESS' : c.issued || 'CERTIFIED',
      title: c.title,
      detail: [c.issuer, clean(c.description)].filter(Boolean).join(' · ')
    })
  }
  if (edu?.degree) {
    rows.push({
      when: edu.grad ? `→ ${edu.grad.toUpperCase()}` : '',
      title: [edu.degree, edu.school].filter(Boolean).join(', '),
      detail: edu.gpa ? `GPA ${edu.gpa}` : ''
    })
  }
  return rows.map((r) => ({ ...r, tone: tone(r.when) }))
}
