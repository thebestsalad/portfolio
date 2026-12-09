import React, { useState } from 'react'
import { useSettings, useTitle } from '../lib/settings'
import { Footer, Stamp } from '../components/ui'

/*
  A small puzzle for curious visitors: a clue in the browser console leads here. Checked in the
  browser only: nothing typed is stored or sent, and nothing sits behind it but this card. It's a
  game, not a secret.
*/
const CLUE = 'Q0tEe2V2MWRlbmNlX2YxcnN0fQ==' // base64 of the flag

// App imports this page up front, so the clue prints once on every page load.
console.log(
  '%c CKD %c You opened the console. You’re my kind of visitor.\nEvidence is never where it looks like it is. Decode this:\n\n  %s\n\nThen bring it to /flag.',
  'background:#FF3B30;color:#000;font-weight:900',
  'color:inherit',
  CLUE
)

export default function Flag() {
  useTitle('Flag')
  const { profile } = useSettings()
  const [guess, setGuess] = useState('')
  const [state, setState] = useState('open') // open | wrong | solved

  function submit(e) {
    e.preventDefault()
    setState(guess.trim() === atob(CLUE) ? 'solved' : 'wrong')
  }

  return (
    <>
      <section className="px-5 md:px-8 pt-16 pb-24 max-w-[760px]">
        <div className="kicker">/FLAG · UNLISTED</div>
        {state !== 'solved' ? (
          <>
            <h1 className="mt-3.5 mb-6 display text-[clamp(48px,7vw,96px)] leading-[0.86] tracking-[-0.05em]">
              Submit
              <br />
              the evidence
            </h1>
            <p className="m-0 mb-8 font-serif text-xl leading-[1.5] text-fg-2">
              Found something in the console? Enter the flag exactly as decoded. Nothing you type here leaves your browser.
            </p>
            <form onSubmit={submit} className="flex flex-col gap-2.5">
              <label htmlFor="flag" className="kicker">FLAG</label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="flag"
                  value={guess}
                  onChange={(e) => {
                    setGuess(e.target.value.slice(0, 64))
                    setState('open')
                  }}
                  placeholder="CKD{…}"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-invalid={state === 'wrong'}
                  aria-describedby="flag-msg"
                  className="flex-[1_1_260px] min-h-[52px] px-3.5 bg-well border border-line-input text-white font-mono text-base focus:border-red focus:outline-none"
                />
                <button type="submit" className="min-h-[52px] px-6 bg-white text-black border-0 font-extrabold cursor-pointer hover:opacity-85">
                  Submit →
                </button>
              </div>
              <div id="flag-msg" role="alert" className="min-h-5 font-mono text-xs text-red">
                {state === 'wrong' && 'Inadmissible. Check your decoding and try again.'}
              </div>
            </form>
          </>
        ) : (
          <div className="relative mt-3.5 border border-white p-8 pb-24">
            <div className="font-mono text-xs tracking-[0.14em] text-red">CF-00 · THE VISITOR</div>
            <h1 className="mt-3 mb-5 display text-[clamp(48px,7vw,96px)] leading-[0.86] tracking-[-0.05em]">
              Flag
              <br />
              accepted
            </h1>
            <p className="m-0 mb-7 font-serif text-xl leading-[1.5] text-fg-2">
              You read the console, decoded the clue and brought it back. That’s the job. If you’re hiring, or just want to
              talk shop, open a line.
            </p>
            {profile.email && (
              <a href={`mailto:${profile.email}?subject=Found%20the%20flag`} className="min-h-[52px] inline-flex items-center px-6 bg-white text-black font-extrabold hover:opacity-85">
                Open a line →
              </a>
            )}
            <div className="absolute right-8 bottom-8">
              <Stamp status="CLOSED" className="text-[26px]" />
            </div>
          </div>
        )}
      </section>
      <Footer />
    </>
  )
}
