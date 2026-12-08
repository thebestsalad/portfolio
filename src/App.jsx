import React, { Suspense, lazy, useEffect, useState } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { getSettings, FALLBACK } from './lib/data'
import { Header, Footer, Loading } from './components/ui'
import { SettingsContext } from './lib/settings'
import Home from './pages/Home'
import CaseFiles from './pages/CaseFiles'
import CaseFile from './pages/CaseFile'
import Docket from './pages/Docket'
import About from './pages/About'
import Privacy from './pages/Privacy'
import { DispatchList, Dispatch } from './pages/Dispatches'

// Admin bundle is lazy-loaded: it never ships to normal visitors.
const Admin = lazy(() => import('./admin/Admin'))

// Hidden admin path. Not linked anywhere on the site. Rename to taste —
// remember: this is obscurity, the security lives in Supabase Auth + RLS.
const ADMIN_PATH = '/console-7f3a'

// HashRouter URLs look like /#/about#story: the second hash is a section id.
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const el = hash && document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function NotFound() {
  return (
    <>
      <section className="px-8 py-24">
        <div className="kicker">404</div>
        <h1 className="display text-section mt-3.5">No such record</h1>
      </section>
      <Footer />
    </>
  )
}

export default function App() {
  const [settings, setSettings] = useState(FALLBACK.settings)
  const isAdmin = useLocation().pathname.startsWith(ADMIN_PATH)

  useEffect(() => {
    getSettings().then(setSettings)
  }, [])

  return (
    <SettingsContext.Provider value={settings}>
      <ScrollManager />
      {/* Not href="#main": with HashRouter that would be a route change. */}
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-3 focus:bg-white focus:text-black font-bold"
      >
        Skip to content
      </a>
      {!isAdmin && <Header />}
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/cases" element={<CaseFiles />} />
            <Route path="/cases/:slug" element={<CaseFile />} />
            <Route path="/dispatches" element={<DispatchList />} />
            <Route path="/dispatches/:slug" element={<Dispatch />} />
            <Route path="/docket" element={<Docket />} />
            <Route path="/about" element={<About />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path={ADMIN_PATH} element={<Admin />} />
            {/* Old v2 links */}
            <Route path="/labs/*" element={<Navigate to="/cases" replace />} />
            <Route path="/experience" element={<Navigate to="/about" replace />} />
            <Route path="/certifications" element={<Navigate to="/about" replace />} />
            <Route path="/recommendations" element={<Navigate to="/about" replace />} />
            <Route path="/contact" element={<Navigate to="/#contact" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
    </SettingsContext.Provider>
  )
}
