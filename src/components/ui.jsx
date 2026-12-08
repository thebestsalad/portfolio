import React, { useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useSettings } from '../lib/settings'

// ---------------- HEADER ----------------
const NAV = [
  { to: '/cases', label: 'Case Files' },
  { to: '/dispatches', label: 'Dispatches' },
  { to: '/docket', label: 'The Docket' },
  { to: '/about', label: 'About' },
  { to: '/#contact', label: 'Contact', plain: true }
]

export function Header() {
  const navCls = ({ isActive }) =>
    isActive ? 'underline underline-offset-[6px] hover:opacity-70' : 'hover:opacity-70'
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 px-8 py-[22px] text-[15px] border-b border-line">
      <Link to="/" className="text-[17px] font-black tracking-[0.02em] hover:opacity-70">
        CKD
      </Link>
      <nav aria-label="Main" className="flex flex-wrap gap-x-7 gap-y-2">
        {NAV.map((l) =>
          l.plain ? (
            <Link key={l.to} to={l.to} className="hover:opacity-70">
              {l.label}
            </Link>
          ) : (
            <NavLink key={l.to} to={l.to} className={navCls}>
              {l.label}
            </NavLink>
          )
        )}
      </nav>
    </header>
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
  const s = profile.socials || {}
  return (
    <div className={`flex flex-wrap justify-between gap-7 text-sm text-fg-4 ${className}`}>
      <span>
        © {new Date().getFullYear()} {profile.name}
        {withLocation && profile.location && ` · ${profile.location}`}
        {note && ` · ${note}`}
      </span>
      <div className="flex flex-wrap gap-7">
        {s.github && <a href={s.github} className="text-fg-4 hover:text-white">GitHub</a>}
        {s.linkedin && <a href={s.linkedin} className="text-fg-4 hover:text-white">LinkedIn</a>}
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
            <pre key={i} className="bg-well border border-line p-5 font-mono text-sm leading-[1.7] text-[#D8D8D8] whitespace-pre-wrap overflow-x-auto">
              {block.replace(/^```\w*\n?/, '').replace(/```$/, '')}
            </pre>
          )
        }
        return <p key={i}>{block}</p>
      })}
    </div>
  )
}

// ---------------- MODAL ----------------
export function Modal({ open, onClose, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80" onClick={onClose} role="dialog" aria-modal="true">
      <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto bg-panel border border-line-strong p-8 relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 min-w-11 min-h-11 border border-line-input font-mono text-sm hover:bg-white hover:text-black">
          ×
        </button>
        {children}
      </div>
    </div>
  )
}

// ---------------- FILE / LINK LIST ----------------
export function FileList({ files, title = 'Attached material' }) {
  if (!files?.length) return null
  return (
    <div className="mt-6">
      <p className="kicker border-b border-line pb-2">{title}</p>
      <ul className="mt-3">
        {files.map((f, i) => (
          <li key={i} className="flex items-center justify-between gap-4 border-b border-line-soft py-3">
            <span className="font-mono text-sm truncate">{f.label}</span>
            <span className="flex gap-4 whitespace-nowrap font-mono text-xs">
              <a href={f.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">View</a>
              <a href={f.url} download className="text-fg-4 hover:text-white">Download</a>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
