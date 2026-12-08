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

// Placeholder until each page is rebuilt (Phase 3).
function Pending({ title }) {
  return (
    <>
      <section className="px-8 pt-16 pb-24">
        <div className="kicker">IN PRODUCTION</div>
        <h1 className="display text-hero mt-3.5">{title}</h1>
      </section>
      <Footer />
    </>
  )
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
      {!isAdmin && <Header />}
      <main>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/cases" element={<CaseFiles />} />
            <Route path="/cases/:slug" element={<CaseFile />} />
            <Route path="/dispatches" element={<Pending title="Dispatches" />} />
            <Route path="/dispatches/:slug" element={<Pending title="Dispatch" />} />
            <Route path="/docket" element={<Docket />} />
            <Route path="/about" element={<About />} />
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
