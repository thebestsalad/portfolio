import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSettings } from '../lib/settings'

/*
  A pretend terminal for the home hero. It is NOT a shell: what's typed is only looked up in the
  fixed list of commands below, which print fixed text or open one of this site's pages. Nothing
  typed is run, sent anywhere or stored, and React prints it as plain text.
*/

const MAX = 40 // longest input accepted
const KEEP = 14 // lines kept on screen

export default function Terminal({ cases = [] }) {
  const { profile } = useSettings()
  const go = useNavigate()
  const [cmd, setCmd] = useState('')
  // The opening lines follow the profile as it loads; null until the visitor runs something.
  const intro = [
    { k: 'cmd', t: 'whoami' },
    { k: 'out', t: `${profile.name.toLowerCase()} · ${(profile.headline || 'cybersecurity & digital forensics').toLowerCase()}` },
    { k: 'dim', t: 'type a command or tap one below · try: help' }
  ]
  const [shown, setLines] = useState(null)
  const lines = shown ?? intro
  const screen = useRef(null)

  useEffect(() => {
    screen.current?.scrollTo({ top: screen.current.scrollHeight })
  }, [lines])

  const caseRow = (c) => `${(c.case_no || '').padEnd(6)} ${c.slug.slice(0, 26).padEnd(27)} [${c.type}]  ${c.status}`
  const find = (q) => cases.find((c) => c.case_no?.toLowerCase() === q || c.slug === q)

  // command → lines to print, or a page to open (a function).
  function answer(c) {
    // Not in help on purpose: the medium flag starts here.
    if (/^ls\s+(-\w*a\w*)$/.test(c)) return ['.  ..  .bash_history  cases/  specialties']
    if (c === 'cat .bash_history' || c === 'history')
      return ['cd /evidence', 'ls', 'exhibit-a.png  cf-00-report.pdf', 'strings exhibit-a.png | less', '# note to self: rot13 is not encryption', 'clear']
    if (/^(cd|ls)\s+\/?evidence\/?$/.test(c)) return ['permission denied. try fetching it like a browser would.']
    const [word, ...args] = c.split(/\s+/)
    const arg = args.join(' ')
    const page = (path, label) => () => {
      print(c, [`→ opening ${label || path} …`])
      setTimeout(() => go(path), 350)
    }
    switch (c === 'ls cases' || c === 'ls cases/' ? 'ls' : word) {
      case 'help':
        return [
          'whoami · ls cases · open <case no.> · cat specialties',
          'cases · dispatches · docket · about · resume · contact · clear'
        ]
      case 'whoami':
        return [`${profile.name.toLowerCase()} · ${(profile.headline || '').toLowerCase()}`, profile.location ? `based in ${profile.location.toLowerCase()}` : null]
      case 'ls':
        return cases.length ? cases.slice(0, 8).map(caseRow) : ['(no case files published yet)']
      case 'open': {
        const hit = find(arg)
        return hit ? page(`/cases/${hit.slug}`, hit.case_no) : [arg ? `no case file "${arg}" · try: ls cases` : 'usage: open <case no.>  e.g. open cf-01']
      }
      case 'cat':
        if (arg === 'specialties') return ['- memory & disk forensics', '- malware triage & deobfuscation', '- network forensics & packet analysis', '- red team operations & pivoting']
        if (arg === 'flag.txt' || arg === 'flag') return ['nice try. it isn’t here.', 'hint: developers keep a console open.']
        return [`cat: ${arg || '?'}: no such file`]
      case 'cases':
        return page('/cases', 'case files')
      case 'dispatches':
        return page('/dispatches')
      case 'docket':
        return page('/docket', 'the docket')
      case 'about':
        return page('/about')
      case 'contact':
        return page('/#contact', 'contact')
      case 'resume':
        if (!profile.resume_url) return ['résumé not posted yet · try: contact']
        return () => {
          print(c, ['→ résumé opens in a new tab'])
          window.open(profile.resume_url, '_blank', 'noopener')
        }
      case 'sudo':
        return ['nice try. this incident has been logged.', '(it hasn’t. nothing here is logged.)']
      case 'rm':
        return ['evidence tampering is a felony.']
      default:
        return null
    }
  }

  function print(c, out, kind = 'out') {
    setLines((l) => [...(l ?? intro), { k: 'cmd', t: c }, ...out.filter(Boolean).map((t) => ({ k: kind, t }))].slice(-KEEP))
  }

  function run(raw) {
    const c = raw.trim().toLowerCase().slice(0, MAX)
    setCmd('')
    if (!c) return
    if (c === 'clear') return setLines([])
    const res = answer(c)
    if (typeof res === 'function') return res()
    if (!res) return print(c, [`command not found: ${c} · try: help`], 'err')
    print(c, res)
  }

  const color = { cmd: 'text-white', out: 'text-fg-3', dim: 'text-fg-5', err: 'text-red' }

  return (
    <div className="w-full max-w-[560px] border border-line-input focus-within:border-white bg-black/90 backdrop-blur-sm font-mono text-[13px]">
      <div className="flex justify-between items-center px-4 py-2.5 border-b border-line-soft text-[11px] tracking-[0.1em] text-fg-5">
        <span>visitor@cesarkdiab.com: ~</span>
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-red" />
          <span className="w-2.5 h-2.5 rounded-full bg-line-input" />
          <span className="w-2.5 h-2.5 rounded-full bg-line-input" />
        </span>
      </div>
      <div ref={screen} className="h-[188px] overflow-y-auto px-4 pt-3 pb-2 leading-[1.7]" aria-live="polite">
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre-wrap break-words ${color[l.k]}`}>
            {l.k === 'cmd' ? <><span className="text-red">$ </span>{l.t}</> : l.t}
          </div>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(cmd)
          }}
          className="flex items-center gap-2"
        >
          <label htmlFor="term" className="text-red shrink-0">visitor@ckd:~$</label>
          <input
            id="term"
            value={cmd}
            onChange={(e) => setCmd(e.target.value.slice(0, MAX))}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="help"
            className="flex-1 min-w-0 bg-transparent border-0 p-0 text-white placeholder:text-fg-5 caret-red focus:outline-none"
          />
        </form>
      </div>
      <div className="flex flex-wrap gap-1.5 px-3 py-2.5 border-t border-line-soft">
        {['help', 'whoami', 'ls cases', 'cat specialties', 'resume', 'clear'].map((c) => (
          <button key={c} type="button" onClick={() => run(c)} className="min-h-9 px-3 border border-line-input bg-transparent text-white text-xs cursor-pointer hover:border-white">
            {c}
          </button>
        ))}
      </div>
    </div>
  )
}
