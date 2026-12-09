import React, { useState } from 'react'
import { useSettings, useTitle } from '../lib/settings'
import { Footer, Stamp } from '../components/ui'

/*
  Three flags for curious visitors. Only SHA-256 fingerprints of the answers live here (this
  code is public), so reading it doesn't solve anything. Checked in the browser only: nothing
  typed is stored or sent, and nothing sits behind it but this page. A game, not a secret.
*/
const CLUE = 'Q0tEe2V2MWRlbmNlX2YxcnN0fQ==' // the easy flag, base64'd for the console

const TIERS = [
  { id: 'EASY', hash: 'b8cbe08d452cf075cb83f99bb1b6cee1c24bb3fa5056b9d74b7a35daaff483ae', hint: 'Developers keep a console open.' },
  { id: 'MEDIUM', hash: '67330226099abc11783f20852d5cd31c1002f0d5daa744b63bc52ee9ca8aed1f', hint: 'The terminal on the home page knows more than it lists. Some files start with a dot.' },
  { id: 'HARD', hash: 'c69887c6e70023f8fe072395a92c3a61750a43d65a82f87b259672398a37d8e7', hint: 'The medium exhibit points to a report. A black box is not a redaction, and documents have properties.' }
]

// App imports this page up front, so the clue prints once on every page load.
console.log(
  '%c CKD %c You opened the console. You’re my kind of visitor.\nEvidence is never where it looks like it is. Decode this:\n\n  %s\n\nThen bring it to /flag. Two harder flags are waiting there.',
  'background:#FF3B30;color:#000;font-weight:900',
  'color:inherit',
  CLUE
)

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export default function Flag() {
  useTitle('Flag')
  const { profile } = useSettings()
  const [guess, setGuess] = useState('')
  const [found, setFound] = useState([]) // tier ids solved this visit (not saved anywhere)
  const [msg, setMsg] = useState(null) // { ok, text }

  async function submit(e) {
    e.preventDefault()
    const h = await sha256(guess.trim())
    const tier = TIERS.find((t) => t.hash === h)
    if (!tier) return setMsg({ ok: false, text: 'Inadmissible. Check your work and try again.' })
    setFound((f) => (f.includes(tier.id) ? f : [...f, tier.id]))
    setGuess('')
    setMsg({ ok: true, text: `${tier.id} flag accepted.` })
  }

  const all = found.length === TIERS.length

  return (
    <>
      <section className="px-5 md:px-8 pt-16 pb-24 flex flex-wrap gap-12 items-start">
        <div className="flex-[1_1_520px] min-w-0 max-w-[720px]">
          <div className="kicker">/FLAG · UNLISTED · {found.length}/{TIERS.length} FOUND</div>
          <h1 className="mt-3.5 mb-6 display text-[clamp(48px,7vw,96px)] leading-[0.86] tracking-[-0.05em]">
            {all ? (
              <>
                Case
                <br />
                closed
              </>
            ) : (
              <>
                Submit
                <br />
                the evidence
              </>
            )}
          </h1>
          <p className="m-0 mb-8 font-serif text-xl leading-[1.5] text-fg-2">
            {all
              ? 'All three. Console, metadata, a broken redaction and a cipher: that’s the job. If you’re hiring, or just want to talk shop, open a line.'
              : 'Three flags are hidden across this site, from easy to hard. Enter one exactly as you recovered it. Nothing you type here leaves your browser.'}
          </p>

          {all ? (
            <div className="flex flex-wrap items-center gap-8">
              {profile.email && (
                <a href={`mailto:${profile.email}?subject=Found%20all%20three%20flags`} className="min-h-[52px] inline-flex items-center px-6 bg-white text-black font-extrabold hover:opacity-85">
                  Open a line →
                </a>
              )}
              <Stamp status="CLOSED" className="text-[26px]" />
            </div>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-2.5">
              <label htmlFor="flag" className="kicker">FLAG</label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="flag"
                  value={guess}
                  onChange={(e) => {
                    setGuess(e.target.value.slice(0, 80))
                    setMsg(null)
                  }}
                  placeholder="CKD{…}"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-invalid={msg?.ok === false}
                  aria-describedby="flag-msg"
                  className="flex-[1_1_260px] min-h-[52px] px-3.5 bg-well border border-line-input text-white font-mono text-base focus:border-red focus:outline-none"
                />
                <button type="submit" className="min-h-[52px] px-6 bg-white text-black border-0 font-extrabold cursor-pointer hover:opacity-85">
                  Submit →
                </button>
              </div>
              <div id="flag-msg" role="alert" className={`min-h-5 font-mono text-xs ${msg?.ok ? 'text-white' : 'text-red'}`}>
                {msg?.text}
              </div>
            </form>
          )}
        </div>

        <ol className="flex-[1_1_320px] m-0 p-0 list-none border border-line">
          {TIERS.map((t, i) => {
            const got = found.includes(t.id)
            return (
              <li key={t.id} className="p-5 border-b border-line last:border-b-0 flex flex-col gap-2">
                <div className="flex justify-between gap-3 font-mono text-xs tracking-[0.14em]">
                  <span>
                    {String(i + 1).padStart(2, '0')} · {t.id}
                  </span>
                  <span className={got ? 'text-red font-bold' : 'text-fg-5'}>{got ? '■ FOUND' : '□ OPEN'}</span>
                </div>
                <p className="m-0 font-serif text-[17px] leading-[1.45] text-fg-3">{t.hint}</p>
              </li>
            )
          })}
        </ol>
      </section>
      <Footer />
    </>
  )
}
