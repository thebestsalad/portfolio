import React, { useEffect, useState } from 'react'
import { supabase, supabaseConfigured } from '../lib/supabase'
import { BTN_GHOST, BTN_PRIMARY, BTN_RED, INPUT, LABEL, PROMPT } from './kit'
import { AboutView, BriefingsView, CasesView, DispatchesView, DocketView, MediaView, SettingsView } from './content'

/*
  The Desk. Reached only via the hidden path (see App.jsx); hiding it is obscurity.
  Security lives in Supabase:
  - Authentication: Supabase Auth, password then an authenticator-app code (TOTP).
  - Authorization: Row Level Security. After supabase/v3-mfa.sql, every write needs a
    session verified with the code (aal2); a password alone can only read.
  - Signups are disabled in the dashboard, so the only account is yours.
*/

const IDLE_MS = 10 * 60 * 1000

const NAV = [
  ['h', 'CONTENT'],
  ['overview', 'Overview'],
  ['cases', 'Case Files'],
  ['dispatches', 'Dispatches'],
  ['docket', 'The Docket'],
  ['briefings', 'Briefings'],
  ['about', 'About'],
  ['h', 'MEDIA'],
  ['media', 'Media'],
  ['h', 'SYSTEM'],
  ['security', 'Security'],
  ['settings', 'Settings']
]

export default function Admin() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [aal, setAal] = useState(null)

  useEffect(() => {
    if (!supabase) return setReady(true)
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const refreshAal = () => supabase.auth.mfa.getAuthenticatorAssuranceLevel().then(({ data }) => setAal(data))
  useEffect(() => {
    if (session) refreshAal()
    else setAal(null)
  }, [session])

  if (!supabaseConfigured) {
    return (
      <Shell>
        <div className="max-w-xl px-8 py-24">
          <h1 className="display text-[44px] leading-[0.9] tracking-[-0.045em]">Desk unavailable</h1>
          <p className="mt-4 text-fg-3 leading-relaxed">
            Supabase isn’t configured. Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in <code className="font-mono">.env</code>. See SETUP.md.
          </p>
        </div>
      </Shell>
    )
  }
  if (!ready || (session && !aal)) return <Shell />
  if (!session) return <Login />
  if (aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') return <Challenge onDone={refreshAal} />
  return <Desk session={session} aal={aal} refreshAal={refreshAal} />
}

const Shell = ({ children }) => <div className="min-h-screen bg-black text-white">{children}</div>

// ---------------- SIGN-IN ----------------
function Gate({ kicker, title, children, onSubmit }) {
  return (
    <Shell>
      <div className="min-h-screen flex items-center justify-center px-4">
        <form onSubmit={onSubmit} className="w-full max-w-sm border border-line-strong bg-panel p-8 flex flex-col gap-4">
          <div className="flex justify-between items-baseline">
            <span className="font-black text-lg">CKD</span>
            <span className="kicker">{kicker}</span>
          </div>
          <h1 className="m-0 display text-[32px] leading-[0.95] tracking-[-0.03em]">{title}</h1>
          {children}
        </form>
      </div>
    </Shell>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setErr('Authentication failed.') // deliberately generic
  }

  return (
    <Gate kicker="DESK" title="Sign in" onSubmit={submit}>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>Email</span>
        <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>Password</span>
        <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={INPUT} />
      </label>
      {err && <p role="alert" className="m-0 font-mono text-xs text-red">{err}</p>}
      <button className={`${BTN_PRIMARY} min-h-12`} disabled={busy}>{busy ? 'Verifying…' : 'Continue'}</button>
    </Gate>
  )
}

function CodeInput({ value, onChange }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={LABEL}>6-digit code from your authenticator app</span>
      <input
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        className={`${INPUT} font-mono text-2xl tracking-[0.4em] text-center`}
      />
    </label>
  )
}

function Challenge({ onDone }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    const { data } = await supabase.auth.mfa.listFactors()
    const factor = data?.totp?.[0]
    const { error } = factor ? await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code }) : { error: true }
    setBusy(false)
    if (error) {
      setCode('')
      return setErr('That code didn’t work. Codes change every 30 seconds.')
    }
    onDone()
  }

  return (
    <Gate kicker="2FA" title="Verify it’s you" onSubmit={submit}>
      <CodeInput value={code} onChange={setCode} />
      {err && <p role="alert" className="m-0 font-mono text-xs text-red">{err}</p>}
      <button className={`${BTN_PRIMARY} min-h-12`} disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Verify'}</button>
      <button type="button" onClick={() => supabase.auth.signOut()} className={`${BTN_GHOST} min-h-11`}>Sign out</button>
    </Gate>
  )
}

// ---------------- THE DESK ----------------
function Desk({ session, aal, refreshAal }) {
  const [route, setRoute] = useState({ view: 'overview' })
  const go = (view, id) => setRoute({ view, id, at: Date.now() })
  const secured = aal.currentLevel === 'aal2'

  // Sign out after 10 idle minutes.
  useEffect(() => {
    let t
    const reset = () => {
      clearTimeout(t)
      t = setTimeout(() => supabase.auth.signOut(), IDLE_MS)
    }
    const events = ['pointerdown', 'pointermove', 'keydown', 'scroll']
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    reset()
    return () => {
      clearTimeout(t)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [])

  const label = NAV.find(([k]) => k === route.view)?.[1] || ''
  const key = `${route.view}-${route.at || 0}` // remount a view when navigated to with a target id
  const views = {
    overview: <Overview go={go} name={session.user.email} />,
    cases: <CasesView key={key} initialId={route.id} />,
    dispatches: <DispatchesView key={key} initialId={route.id} />,
    docket: <DocketView key={key} initialId={route.id} />,
    briefings: <BriefingsView />,
    about: <AboutView />,
    media: <MediaView />,
    security: <Security session={session} aal={aal} refreshAal={refreshAal} />,
    settings: <SettingsView />
  }

  return (
    <Shell>
      <div className="min-h-screen flex flex-wrap text-sm">
        <aside className="flex-[1_1_220px] max-w-[248px] border-r border-line px-3.5 py-[22px] flex flex-col gap-0.5 md:sticky md:top-0 md:h-screen">
          <div className="px-2.5 pb-[22px] flex justify-between items-baseline">
            <span className="font-black text-lg">CKD</span>
            <span className="kicker">DESK</span>
          </div>
          <nav aria-label="Desk" className="flex flex-col gap-0.5">
            {NAV.map(([k, text], n) =>
              k === 'h' ? (
                <div key={n} className="px-2.5 pt-[18px] pb-1.5 font-mono text-[11px] tracking-[0.14em] text-fg-5">{text}</div>
              ) : (
                <button
                  key={k}
                  type="button"
                  onClick={() => go(k)}
                  aria-current={route.view === k ? 'page' : undefined}
                  className={`min-h-10 flex justify-between items-center px-2.5 border-0 border-l-[3px] text-[15px] font-semibold text-left cursor-pointer ${route.view === k ? 'bg-[#141414] text-white border-red' : 'bg-transparent text-fg-3 border-transparent hover:bg-[#141414]'}`}
                >
                  {text}
                  {k === 'security' && !secured && <span className="font-mono text-[11px] text-red">OFF</span>}
                </button>
              )
            )}
          </nav>
          <div className="mt-auto pt-[18px] px-2.5 border-t border-line font-mono text-[11px] leading-[1.9] text-fg-4">
            <div className="truncate">{session.user.email}</div>
            <div>2FA · <span className={secured ? 'text-white' : 'text-red'}>{secured ? 'verified' : 'off'}</span> · 10 min idle</div>
            <button type="button" onClick={() => supabase.auth.signOut()} className={`${BTN_GHOST} mt-2.5 w-full font-mono text-[11px] tracking-[0.08em]`}>SIGN OUT</button>
          </div>
        </aside>

        <main className="flex-[999_1_720px] min-w-0">
          <div className="flex flex-wrap gap-3 justify-between items-center px-8 py-3.5 border-b border-line">
            <div className="font-mono text-xs text-fg-4 tracking-[0.08em]">
              DESK / <span className="text-white">{label.toUpperCase()}</span>
            </div>
            <a href="#/" target="_blank" rel="noreferrer" className={`${BTN_GHOST} inline-flex items-center font-mono text-xs`}>VIEW SITE ↗</a>
          </div>
          {!secured && route.view !== 'security' && (
            <div className="px-8 py-3 bg-red text-black flex flex-wrap justify-between items-center gap-3 font-semibold">
              Two-factor sign-in is off. Anyone with your password can edit the site.
              <button type="button" onClick={() => go('security')} className="min-h-9 px-3 bg-black text-white border-0 font-bold cursor-pointer">Set up 2FA →</button>
            </div>
          )}
          {views[route.view]}
        </main>
      </div>
    </Shell>
  )
}

// ---------------- OVERVIEW ----------------
// Every leftover [writing prompt] and every draft, each a link to its editor.
const SETTING_VIEW = { profile: 'settings', home: 'settings', about: 'about', briefings: 'briefings', docket: 'docket' }

function findPrompts(value, path = []) {
  if (typeof value === 'string') return PROMPT.test(value) ? [{ field: path.filter((p) => typeof p === 'string').pop(), text: value.match(PROMPT)[0] }] : []
  if (Array.isArray(value)) return value.flatMap((v, i) => findPrompts(v, [...path, i]))
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => (k === 'code' ? [] : findPrompts(v, [...path, k]))) // code panes redact on purpose
  }
  return []
}

function Overview({ go, name }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    const q = (t) => supabase.from(t).select('*')
    Promise.all([q('labs'), q('dispatches'), q('docket_matters'), q('site_settings'), q('experience')]).then((res) => {
      const bad = res.find((r) => r.error)
      if (bad) return setErr(bad.error.message)
      const [cases, dispatches, matters, settings, experience] = res.map((r) => r.data)
      setData({ cases, dispatches, matters, settings, experience })
    })
  }, [])

  if (err) return <p className="p-8 font-mono text-xs text-red">{err}</p>
  if (!data) return <p className="p-8 font-mono text-xs text-fg-5">Loading…</p>

  const todo = []
  const add = (rows, view, label) =>
    rows.forEach((r) => {
      if ('published' in r && !r.published) todo.push({ view, id: r.id, where: label(r), text: 'Draft — not published' })
      findPrompts(r).forEach((p) => todo.push({ view, id: r.id, where: label(r), text: `${p.field}: ${p.text}` }))
    })
  add(data.cases, 'cases', (r) => `${r.case_no} ${r.title}`)
  add(data.dispatches, 'dispatches', (r) => r.title)
  add(data.matters, 'docket', (r) => `Docket · ${r.title}`)
  add(data.experience, 'about', (r) => `Path · ${r.role}`)
  data.settings.forEach((s) =>
    findPrompts(s.value).forEach((p) => todo.push({ view: SETTING_VIEW[s.key] || 'settings', where: s.key[0].toUpperCase() + s.key.slice(1), text: `${p.field}: ${p.text}` }))
  )

  const live = (rows) => rows.filter((r) => r.published).length
  const hour = new Date().getHours()
  const tiles = [
    ['CASE FILES', data.cases.length, `${live(data.cases)} live · ${data.cases.length - live(data.cases)} drafts`],
    ['DISPATCHES', data.dispatches.length, `${live(data.dispatches)} live · ${data.dispatches.length - live(data.dispatches)} drafts`],
    ['DOCKET MATTERS', data.matters.length, `${live(data.matters)} live`],
    ['NEEDS INPUT', todo.length, 'prompts and drafts', true]
  ]

  return (
    <div className="px-8 pt-9 pb-12 flex flex-col gap-8">
      <div className="flex flex-wrap justify-between items-end gap-4">
        <h1 className="m-0 display text-[52px] leading-[0.9] tracking-[-0.045em]">
          Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'},
          <br />
          {name.split('@')[0].split(/[._]/)[0].replace(/^\w/, (c) => c.toUpperCase())}.
        </h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => go('cases')} className={`${BTN_PRIMARY} min-h-[46px]`}>+ New case file</button>
          <button type="button" onClick={() => go('dispatches')} className={`${BTN_GHOST} min-h-[46px] border-white`}>+ New dispatch</button>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-px bg-line border border-line">
        {tiles.map(([k, n, sub, alert]) => (
          <div key={k} className="bg-black p-5">
            <div className="font-mono text-[11px] tracking-[0.12em] text-fg-4">{k}</div>
            <div className={`text-[44px] font-black tracking-[-0.03em] mt-1.5 ${alert && n ? 'text-red' : ''}`}>{n}</div>
            <div className="text-fg-4">{sub}</div>
          </div>
        ))}
      </div>

      <section className="border border-line">
        <div className="flex justify-between px-[18px] py-3.5 border-b border-line">
          <h2 className="m-0 text-base font-extrabold uppercase tracking-[0.02em]">Needs your input</h2>
          <span className="font-mono text-xs text-red">{todo.length} open</span>
        </div>
        {todo.length === 0 && <p className="m-0 px-[18px] py-5 text-fg-4">Nothing waiting. Every page is filled in and live.</p>}
        <ul className="m-0 p-0 list-none">
          {todo.map((t, n) => (
            <li key={n}>
              <button type="button" onClick={() => go(t.view, t.id)} className="w-full flex flex-wrap items-center gap-x-4 gap-y-1 px-[18px] py-3 bg-transparent border-0 border-b border-line-soft text-left text-white cursor-pointer hover:bg-[#0F0F0F]">
                <span className="flex-[0_0_220px] min-w-0 font-semibold truncate">{t.where}</span>
                <span className="flex-1 min-w-[200px] font-mono text-xs text-fg-3">{t.text}</span>
                <span className="font-mono text-[11px] text-fg-5">EDIT →</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

// ---------------- SECURITY ----------------
function Security({ session, aal, refreshAal }) {
  const [factors, setFactors] = useState(null)
  const [enroll, setEnroll] = useState(null) // { id, qr, secret }
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')

  const load = () => supabase.auth.mfa.listFactors().then(({ data }) => setFactors(data?.totp || []))
  useEffect(() => {
    load()
  }, [])

  async function start() {
    setMsg('')
    const { data: all } = await supabase.auth.mfa.listFactors()
    for (const f of all?.all || []) if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id }) // abandoned attempts
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `CKD Desk ${new Date().toISOString().slice(0, 10)}` })
    if (error) return setMsg(error.message)
    setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
  }

  async function verify(e) {
    e.preventDefault()
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enroll.id, code })
    setCode('')
    if (error) return setMsg('That code didn’t work. Scan again or wait for the next code.')
    setEnroll(null)
    setMsg('2FA is on.')
    await load()
    refreshAal()
  }

  async function remove(f) {
    if (!confirm('Remove this authenticator? Until you add another, a password alone can sign in.')) return
    const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id })
    setMsg(error ? error.message : 'Authenticator removed.')
    await load()
    refreshAal()
  }

  const secured = aal.currentLevel === 'aal2'
  const row = (k, v) => (
    <div className="flex flex-wrap gap-x-6 gap-y-1 py-3 border-b border-line-soft">
      <span className={`${LABEL} flex-[0_0_180px]`}>{k}</span>
      <span>{v}</span>
    </div>
  )

  return (
    <div className="px-8 py-9 flex flex-col gap-10 max-w-[860px]">
      <section>
        <h2 className="m-0 mb-4 display text-[32px] tracking-[-0.03em]">This session</h2>
        {row('Signed in as', session.user.email)}
        {row('Last sign-in', session.user.last_sign_in_at ? new Date(session.user.last_sign_in_at).toLocaleString() : '—')}
        {row('Verification', secured ? 'Password + authenticator code' : <span className="text-red">Password only</span>)}
        {row('Idle sign-out', 'After 10 minutes')}
        <button type="button" onClick={() => confirm('Sign out on every device, including this one?') && supabase.auth.signOut({ scope: 'global' })} className={`${BTN_GHOST} mt-5`}>
          Sign out everywhere
        </button>
      </section>

      <section>
        <h2 className="m-0 mb-4 display text-[32px] tracking-[-0.03em]">Two-factor sign-in</h2>
        {!factors ? (
          <p className="font-mono text-xs text-fg-5">Loading…</p>
        ) : factors.length > 0 ? (
          <>
            {factors.map((f) => (
              <div key={f.id} className="flex flex-wrap justify-between items-center gap-3 py-3 border-b border-line-soft">
                <span>
                  <span className="block font-semibold">{f.friendly_name || 'Authenticator app'}</span>
                  <span className="font-mono text-[11px] text-fg-4">Added {new Date(f.created_at).toLocaleDateString()}</span>
                </span>
                <button type="button" onClick={() => remove(f)} className={`${BTN_GHOST} hover:border-red hover:text-red`}>Remove</button>
              </div>
            ))}
            <div className="mt-6 border border-line p-5 flex flex-col gap-2">
              <span className={LABEL}>Last step: lock writes behind 2FA</span>
              <p className="m-0 text-fg-3 leading-relaxed">
                Run <code className="font-mono text-white">supabase/v3-mfa.sql</code> in the Supabase SQL Editor once. After that, a
                password alone can’t change anything: every save and upload needs a session verified with your code.
              </p>
            </div>
          </>
        ) : enroll ? (
          <form onSubmit={verify} className="flex flex-wrap gap-8 items-start">
            <div className="bg-white p-3">
              <img src={enroll.qr} alt="QR code to add the Desk to your authenticator app" width="180" height="180" />
            </div>
            <div className="flex-1 min-w-[260px] flex flex-col gap-4">
              <p className="m-0 text-fg-3 leading-relaxed">
                Scan this with an authenticator app (1Password, Google Authenticator, Authy…), then enter the 6-digit code it shows.
              </p>
              <p className="m-0 font-mono text-[11px] text-fg-4 break-all">Can’t scan? Key: {enroll.secret}</p>
              <CodeInput value={code} onChange={setCode} />
              <div className="flex gap-2">
                <button className={BTN_RED} disabled={code.length !== 6}>Turn on 2FA</button>
                <button type="button" onClick={() => setEnroll(null)} className={BTN_GHOST}>Cancel</button>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-4 items-start">
            <p className="m-0 text-fg-3 leading-relaxed">
              Off. Add an authenticator app so signing in needs your password and a code from your phone.
            </p>
            <button type="button" onClick={start} className={BTN_PRIMARY}>Set up authenticator app</button>
          </div>
        )}
        {msg && <p role="status" className="mt-4 mb-0 font-mono text-xs text-fg-3">{msg}</p>}
      </section>
    </div>
  )
}
