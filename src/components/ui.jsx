import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSettings } from '../lib/settings'

// Light/dark switch. public/theme.js sets the starting mode before the page draws; a choice is remembered.
function ThemeToggle() {
  const [light, setLight] = useState(() => document.documentElement.classList.contains('light'))
  function flip() {
    const next = !light
    document.documentElement.classList.toggle('light', next)
    try {
      localStorage.setItem('theme', next ? 'light' : 'dark')
    } catch {
      // storage blocked: the switch still works for this visit
    }
    setLight(next)
  }
  return (
    <button
      type="button"
      onClick={flip}
      aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
      title={light ? 'Dark mode' : 'Light mode'}
      className={`${PILL} w-11 justify-center px-0 bg-transparent text-white border-line-input hover:border-white`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-5 h-5 shrink-0" aria-hidden="true">
        {light ? (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
      </svg>
    </button>
  )
}

// ---------------- HEADER + MENU ----------------
// A home button and a burger that opens a full-screen, numbered index of the site.
const NAV = [
  { to: '/', label: 'Home', note: 'Front page' },
  { to: '/cases', label: 'Case Files', note: 'Operations, labs & builds' },
  { to: '/dispatches', label: 'Dispatches', note: 'Notes from the field' },
  { to: '/docket', label: 'The Docket', note: 'Digital evidence in court' },
  { to: '/about', label: 'About', note: 'Path, skills & credentials' },
  { to: '/#contact', label: 'Contact', note: 'Open a line' }
]

const BAR = 'flex items-center justify-between gap-4 px-5 md:px-8 py-[18px] border-b border-line'
const PILL = 'min-h-11 inline-flex items-center gap-3 px-4 whitespace-nowrap border font-mono text-xs tracking-[0.14em] cursor-pointer transition-colors'

// Three bars that fold into an X.
function Burger({ open }) {
  const bar = 'absolute left-0 h-[2px] w-[18px] bg-current transition-transform duration-300'
  return (
    <span className="relative w-[18px] h-3" aria-hidden="true">
      <span className={`${bar} top-0 ${open ? 'translate-y-[5px] rotate-45' : ''}`} />
      <span className={`${bar} top-[5px] ${open ? 'scale-x-0' : ''}`} />
      <span className={`${bar} top-[10px] ${open ? '-translate-y-[5px] -rotate-45' : ''}`} />
    </span>
  )
}

export function Header() {
  const { pathname, key, state } = useLocation()
  // Inside a section (a case, a dispatch), offer a way back to its index. Docket entries say so via link state.
  const section = pathname.split('/')[1]
  const back = pathname.split('/').length > 2 && (state?.back || { cases: ['/cases', 'CASE FILES'], dispatches: ['/dispatches', 'DISPATCHES'] }[section])
  const [openAt, setOpenAt] = useState(null) // the location the menu was opened on
  const open = openAt === key // any navigation, back/forward included, closes it
  const close = useCallback(() => setOpenAt(null), [])
  const button = useRef(null)

  return (
    <>
      <header className={BAR}>
        <Link to="/" className="text-[17px] font-black tracking-[0.02em] hover:opacity-70" aria-label="CKD, home">
          CKD
        </Link>
        <div className="flex gap-2">
          {back && (
            <Link to={back[0]} className={`${PILL} border-line-input hover:border-white`}>
              <span aria-hidden="true">←</span> {back[1]}
            </Link>
          )}
          {pathname !== '/' && (
            <Link to="/" className={`${PILL} border-line-input hover:border-white ${back ? 'max-md:hidden' : ''}`}>
              <span aria-hidden="true">←</span> HOME
            </Link>
          )}
          <ThemeToggle />
          <button
            ref={button}
            type="button"
            onClick={() => setOpenAt(key)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label="Menu"
            className={`${PILL} max-sm:px-3 bg-white text-black border-white hover:bg-red hover:border-red`}
          >
            <span className="max-sm:hidden">MENU</span> <Burger open={false} />
          </button>
        </div>
      </header>
      {open && <Menu onClose={close} returnTo={button} />}
    </>
  )
}

function Menu({ onClose, returnTo }) {
  const { profile } = useSettings()
  const { pathname } = useLocation()
  const close = useRef(null)

  // Lock the page behind, close on Escape, and hand focus back to the burger after.
  useEffect(() => {
    const back = returnTo.current
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    close.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      back?.focus()
    }
  }, [onClose, returnTo])

  const here = (to) => (to === '/' ? pathname === '/' : !to.includes('#') && pathname.startsWith(to))
  const links = (profile.links || []).filter((l) => l.label && /^(https?:|mailto:)/i.test(l.url || ''))

  return (
    <div id="site-menu" role="dialog" aria-modal="true" aria-label="Site menu" className="menu-in fixed inset-0 z-50 bg-black text-white flex flex-col overflow-y-auto">
      <div className={BAR}>
        <Link to="/" onClick={onClose} className="text-[17px] font-black tracking-[0.02em] hover:opacity-70">
          CKD
        </Link>
        <button ref={close} type="button" onClick={onClose} className={`${PILL} bg-red text-black border-red hover:bg-white hover:border-white`}>
          CLOSE <Burger open />
        </button>
      </div>

      <div className="flex-1 px-8 py-10 flex flex-wrap gap-x-16 gap-y-12">
        <nav aria-label="Main" className="flex-[999_1_560px] min-w-0">
          <div className="kicker pb-3 border-b-4 border-white">INDEX · {NAV.length} SECTIONS</div>
          <ol className="m-0 p-0 list-none">
            {NAV.map((l, n) => (
              <li key={l.to} className="menu-item border-b border-line" style={{ animationDelay: `${60 + n * 45}ms` }}>
                <Link
                  to={l.to}
                  onClick={onClose}
                  aria-current={here(l.to) ? 'page' : undefined}
                  className="group flex items-baseline gap-5 py-3.5 hover:text-red"
                >
                  <span className="w-8 shrink-0 font-mono text-xs text-fg-5 group-hover:text-red">{String(n + 1).padStart(2, '0')}</span>
                  <span className="display text-[clamp(34px,6vw,76px)] leading-[0.95] tracking-[-0.045em] transition-transform duration-300 group-hover:translate-x-3">
                    {l.label}
                  </span>
                  {here(l.to) && <span className="w-2.5 h-2.5 self-center rounded-full bg-red shrink-0" aria-label="(current page)" />}
                  <span className="ml-auto hidden sm:block font-serif italic text-lg text-fg-4 group-hover:text-red">{l.note}</span>
                  <span className="font-mono text-sm opacity-0 -translate-x-2 transition duration-300 group-hover:opacity-100 group-hover:translate-x-0" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <aside className="flex-[1_1_260px] flex flex-col gap-8 menu-item" style={{ animationDelay: '320ms' }}>
          {profile.resume_url && (
            <a href={profile.resume_url} target="_blank" rel="noreferrer" className="group block border border-white p-5 hover:bg-white hover:text-black">
              <span className="kicker group-hover:text-black">THE RECORD</span>
              <span className="mt-2 flex justify-between items-baseline display text-[30px] leading-none tracking-[-0.03em]">
                Résumé <span className="font-mono text-sm font-normal">PDF ↗</span>
              </span>
            </a>
          )}
          <div>
            <div className="kicker pb-3 border-b border-line">ON THE RECORD</div>
            <a href={`mailto:${profile.email}`} className="block py-3 border-b border-line-soft font-mono text-sm hover:text-red">{profile.email}</a>
            {links.map((l, i) => (
              <a key={i} href={l.url} target="_blank" rel="noreferrer" className="flex justify-between py-3 border-b border-line-soft hover:text-red">
                {l.label} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
          {profile.location && <p className="m-0 mt-auto font-serif italic text-fg-4">{profile.name} · {profile.location}</p>}
        </aside>
      </div>
    </div>
  )
}

// ---------------- TICKER ----------------
export function Ticker({ label, items }) {
  if (!items?.length) return null
  return (
    <div className="border-b border-line px-8 py-2.5 flex flex-wrap items-center gap-x-8 gap-y-2 font-mono text-xs tracking-[0.04em] text-fg-3">
      <span className="inline-flex items-center gap-2 font-medium text-white">
        <span className="w-2 h-2 rounded-full bg-red" aria-hidden="true" />
        {label}
      </span>
      {items.map((t, i) => (
        <span key={i}>{t}</span>
      ))}
    </div>
  )
}

// ---------------- SECTION HEAD ----------------
// Heavy white rule, big uppercase title, optional kicker above and action right.
// Smaller variant (About, Case File findings): size="text-[44px] leading-[0.9] tracking-[-0.045em]"
export function SectionHead({ title, kicker, action, className = 'mb-10', size = 'text-section' }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-4 border-t-4 border-white pt-[18px] ${className}`}>
      <div>
        {kicker && <div className="kicker mb-2.5">{kicker}</div>}
        <h2 className={`m-0 display ${size}`}>{title}</h2>
      </div>
      {action}
    </div>
  )
}

// ---------------- CONTACT BLOCK + FOOTERS ----------------
// "Open a line →" closer used on Home and About; includes the footer row.
export function ContactBlock({ label = 'Tips, leads & opportunities' }) {
  const { profile } = useSettings()
  return (
    <section id="contact" className="px-8 pb-10 scroll-mt-4">
      <a href={`mailto:${profile.email}`} className="block border-t border-white pt-7 hover:opacity-70">
        <div className="font-serif italic text-xl text-fg-4">{label}</div>
        <div className="display text-contact mt-2">Open a line →</div>
      </a>
      <FooterRow className="mt-16" withLocation />
    </section>
  )
}

export function Footer({ note }) {
  return (
    <footer className="border-t border-line p-8">
      <FooterRow note={note} />
    </footer>
  )
}

function FooterRow({ className = '', note, withLocation }) {
  const { profile } = useSettings()
  // Named links from the Desk (Settings → Profile). Only web and mail links are shown.
  const links = (profile.links || []).filter(
    (l) => l.label && /^(https?:|mailto:)/i.test(l.url || '')
  )
  return (
    <div className={`flex flex-wrap justify-between gap-7 text-sm text-fg-4 ${className}`}>
      <span>
        © {new Date().getFullYear()} {profile.name}
        {withLocation && profile.location && ` · ${profile.location}`}
        {note && ` · ${note}`}
      </span>
      <div className="flex flex-wrap gap-7">
        {links.map((l, i) => (
          <a key={i} href={l.url} target="_blank" rel="noreferrer" className="text-fg-4 hover:text-white">{l.label}</a>
        ))}
        <a href={`mailto:${profile.email}`} className="text-fg-4 hover:text-white">{profile.email}</a>
        <Link to="/privacy" className="text-fg-4 hover:text-white">Privacy &amp; terms</Link>
      </div>
    </div>
  )
}

// ---------------- SMALL PIECES ----------------
export const Stamp = ({ status, className = 'text-lg' }) => (
  <span className={`stamp ${status === 'CLOSED' ? 'text-red' : 'text-white'} ${className}`}>{status}</span>
)

// Striped stand-in for a missing photo; shows the image once there is one.
export function Media({ src, alt = '', label, className = '' }) {
  if (src) return <img src={src} alt={alt} className={`object-cover ${className}`} />
  return (
    <div className={`ph flex items-center justify-center text-center font-mono text-xs text-fg-5 ${className}`}>
      {label}
    </div>
  )
}

export function Loading() {
  return <p className="font-mono text-xs text-fg-5 py-16 text-center animate-pulse">[ loading… ]</p>
}

// ---------------- MARKDOWN-LITE (safe, no HTML injection) ----------------
export function MarkdownLite({ text }) {
  if (!text) return null
  const blocks = text.split(/\n{2,}/)
  return (
    <div className="space-y-5 font-serif text-[21px] leading-[1.55] text-fg-2">
      {blocks.map((block, i) => {
        const lines = block.split('\n')
        if (lines.every((l) => l.trim().startsWith('- '))) {
          return (
            <ul key={i} className="list-none space-y-2">
              {lines.map((l, j) => (
                <li key={j} className="flex gap-3">
                  <span className="text-red font-mono select-none" aria-hidden="true">—</span>
                  <span>{l.trim().slice(2)}</span>
                </li>
              ))}
            </ul>
          )
        }
        if (block.startsWith('## ')) {
          return (
            <h3 key={i} className="pt-4 font-sans display text-[30px] leading-none tracking-[-0.035em] text-white">
              {block.slice(3)}
            </h3>
          )
        }
        if (block.startsWith('```') && block.endsWith('```')) {
          return (
            <pre key={i} className="bg-well border border-line p-5 font-mono text-sm leading-[1.7] text-fg-2 whitespace-pre-wrap overflow-x-auto">
              {block.replace(/^```\w*\n?/, '').replace(/```$/, '')}
            </pre>
          )
        }
        return <p key={i}>{block}</p>
      })}
    </div>
  )
}
