import React from 'react'
import { useSettings, useTitle } from '../lib/settings'
import { Footer, MarkdownLite } from '../components/ui'

// Update UPDATED and the text whenever a feature changes what the site stores or sends.
const UPDATED = 'December 7, 2026'

const text = (name, email) => `## Privacy

This is a personal site. It has no analytics, no ads, no trackers, no sign-up and no cookies, so there is no cookie banner.

## What the hosts see

The pages are served by GitHub Pages, and the case files, dispatches and Docket are loaded from Supabase. Like any web host, both receive the standard details of each request (your IP address, browser and the page asked for) and may keep them briefly in their own logs for security and reliability. I don’t receive those logs, and nothing here builds a profile of you. Fonts are served from this site, not Google.

## What stays in your browser

When you rule on a hypothetical in “You be the judge” on The Docket, your answers are saved in your browser’s local storage so the score survives a reload. They never leave your device. Clearing this site’s data in your browser deletes them. If you switch between light and dark mode, that choice is kept the same way, as one word (“light” or “dark”).

## Email

If you email me, I get what you send: your address, your message and anything attached. I use it only to reply. I don’t share it, sell it or add you to a list. Ask and I’ll delete our thread.

## Children

The site isn’t directed at children under 13 and collects nothing from anyone.

## Terms

- The writing, images and case files here are © ${name} unless marked otherwise. Quote with a link; ask before republishing.
- Every case file describes work on my own systems, training labs, or systems I was authorized to test. Nothing here is permission or instruction to test a system you don’t own or aren’t authorized to test.
- The Docket and its dispatches are commentary and analysis, not legal advice, and reading them creates no attorney–client relationship.
- Views here are my own, not those of my employers, UTSA or the Global Intelligence Association.
- The site is provided as is. Links to other sites are not endorsements, and I’m not responsible for their content.

## Security

Found a vulnerability? Email ${email} before disclosing it. Please don’t test with anything that could take the site down or touch other people’s data. Good-faith reports are welcome, and I won’t pursue legal action against them. The same contact is published at /.well-known/security.txt.

## Changes

When this page changes, the date at the top changes with it.`

export default function Privacy() {
  useTitle('Privacy & terms')
  const { profile } = useSettings()
  return (
    <>
      <section className="px-8 pt-16 pb-10 border-b-4 border-white">
        <div className="kicker">LAST UPDATED · {UPDATED.toUpperCase()}</div>
        <h1 className="mt-3.5 mb-0 display text-[clamp(52px,7vw,104px)] leading-[0.84] tracking-[-0.05em]">Privacy &amp; terms</h1>
      </section>
      <div className="px-8 pt-12 pb-[104px] max-w-[784px]">
        <MarkdownLite text={text(profile.name, profile.email)} />
      </div>
      <Footer />
    </>
  )
}
