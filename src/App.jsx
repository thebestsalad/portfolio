import React, { Suspense, lazy, useEffect, useState } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { getSettings, FALLBACK } from './lib/data'
import { Header, Loading } from './components/ui'
import { SettingsContext } from './lib/settings'
import Home from './pages/Home'
import CaseFiles from './pages/CaseFiles'
import CaseFile from './pages/CaseFile'
import Docket from './pages/Docket'
import About from './pages/About'
import Privacy from './pages/Privacy'
import Flag from './pages/Flag'
import { ErrorBoundary, NotFound } from './pages/Errors'
import { DispatchList, Dispatch } from './pages/Dispatches'

// Admin bundle is lazy-loaded: it never ships to normal visitors.
const Admin = lazy(() => import('./admin/Admin'))

// Admin path. Not linked anywhere on the site; the security is Supabase Auth + 2FA + RLS.
const ADMIN_PATH = '/admin'

// /about#path: the hash is a section id to scroll to.
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const el = hash && document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  const [settings, setSettings] = useState(FALLBACK.settings)
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith(ADMIN_PATH)

  useEffect(() => {
    getSettings().then(setSettings)
  }, [])

  return (
    <SettingsContext.Provider value={settings}>
      <ScrollManager />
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
        <ErrorBoundary key={pathname}>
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
              <Route path="/flag" element={<Flag />} />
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
        </ErrorBoundary>
      </main>
    </SettingsContext.Provider>
  )
}
