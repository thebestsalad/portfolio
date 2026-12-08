import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Footer } from '../components/ui'
import { useTitle } from '../lib/settings'

const LINKS = [
  ['/', 'Home'],
  ['/cases', 'Case Files'],
  ['/dispatches', 'Dispatches'],
  ['/about', 'About']
]

function ErrorLayout({ code, stamp, title, children, actions }) {
  useTitle(title)
  return (
    <>
      <section className="px-8 pt-20 pb-[104px] min-h-[70vh] flex flex-col justify-center">
        <div className="flex flex-wrap items-end justify-between gap-8 border-b-4 border-white pb-8">
          <div>
            <div className="kicker">ERROR {code}</div>
            <h1 className="mt-3.5 mb-0 display text-[clamp(56px,9vw,140px)] leading-[0.84] tracking-[-0.055em]">{title}</h1>
          </div>
          <span className="stamp text-red text-2xl mb-3">{stamp}</span>
        </div>
        <div className="mt-8 max-w-[640px] font-serif text-[22px] leading-[1.5] text-fg-2">{children}</div>
        <div className="mt-10 flex flex-wrap gap-3">{actions}</div>
      </section>
      <Footer />
    </>
  )
}

const linkBtn = 'min-h-12 inline-flex items-center px-5 border border-white font-mono text-[13px] tracking-[0.08em] hover:bg-white hover:text-black'

/** 404: an unknown address, or a case file / dispatch that doesn't exist (or isn't published). */
export function NotFound({ title = 'No such record', what = 'page' }) {
  const { pathname } = useLocation()
  return (
    <ErrorLayout
      code="404"
      stamp="NOT FOUND"
      title={title}
      actions={LINKS.map(([to, label]) => (
        <Link key={to} to={to} className={linkBtn}>
          {label.toUpperCase()}
        </Link>
      ))}
    >
      <p className="m-0">
        There’s no {what} at <code className="font-mono text-lg text-white break-all">{pathname}</code>. It may have moved, or it was
        never filed.
      </p>
    </ErrorLayout>
  )
}

/** Shown when a page crashes. Reset by changing `key` (App passes the path). */
export class ErrorBoundary extends React.Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error) {
    console.error(error)
  }
  render() {
    if (!this.state.error) return this.props.children
    // After a deploy, an open tab can ask for code files that no longer exist; a reload fixes it.
    const stale = /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(String(this.state.error?.message))
    return (
      <ErrorLayout
        code={stale ? 'UPDATED' : '500'}
        stamp={stale ? 'REVISED' : 'MALFUNCTION'}
        title={stale ? 'New version' : 'Something broke'}
        actions={
          <>
            <button type="button" onClick={() => location.reload()} className={`${linkBtn} bg-white text-black cursor-pointer hover:opacity-85`}>
              RELOAD
            </button>
            <a href="/" className={linkBtn}>
              HOME
            </a>
          </>
        }
      >
        <p className="m-0">
          {stale
            ? 'The site was updated while this tab was open. Reload to get the new version.'
            : 'This page hit an error it couldn’t recover from. Reloading usually fixes it; if it doesn’t, email me and tell me where it happened.'}
        </p>
      </ErrorLayout>
    )
  }
}
