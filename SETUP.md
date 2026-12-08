# cesarkdiab.com — Setup

Vite + React + Tailwind, served by GitHub Pages. Content, sign-in and uploads live in Supabase.
Visitors never need Supabase to be up: every deploy saves a snapshot of the live content
(`src/lib/snapshot.json`) that the site falls back to.

## 1. Run locally

```bash
npm install
npm run dev
```

- Site: `http://localhost:5173/`
- The Desk (admin): `http://localhost:5173/admin`. Not linked anywhere; the path is not the
  security. Supabase Auth, 2FA and Row Level Security are.

Without a `.env`, the site runs on the snapshot and the Desk shows a setup notice.

## 2. Supabase (one-time)

1. Create a Supabase project.
2. Authentication → Sign In / Providers → **turn off "Allow new users to sign up"**, and turn on
   **"Prevent use of leaked passwords"** (may need a paid plan).
3. Authentication → Users → **Add user**: your email and a strong, unique password.
4. SQL Editor → run these files in order:
   1. `supabase/schema.sql`: tables, storage bucket.
   2. `supabase/v3.sql`: case-file fields, dispatches, page settings, draft content.
   3. `supabase/v3-docket.sql`: Docket matters.
   4. `supabase/v3-security.sql`: writes for your account only, audit log, upload limits.
      Its last result must list exactly one email: yours.
5. Settings → API: put the project URL and anon key in `.env`:

   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

   The anon key ships to browsers by design: it can only read what is published.
6. `npm run dev`, open the Desk, sign in, go to **Security** and add your authenticator app
   (and a backup on a second device).
7. Only then run `supabase/v3-mfa.sql`: from now on every save needs your 6-digit code.
8. Optional: `supabase/v3-cleanup.sql` removes v2 leftovers (keeps anything with data).

## 3. Deploy

Pushing to `main` deploys through `.github/workflows/deploy.yml`. It also redeploys on the
1st of every month, which refreshes the content snapshot and the `security.txt` expiry date.

Repository → Settings → Secrets and variables → Actions → **Variables** (not secrets):
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

`npm run build` also runs `scripts/prerender.mjs`: one HTML file per page and per published case
file or dispatch (so `/about` loads with "200 OK" and its own title), `404.html` for anything else,
plus `sitemap.xml` and `robots.txt`. Old `/#/about`-style links redirect to `/about`.

`.github/workflows/keepalive.yml` pings Supabase every 3 days so the free tier never pauses.
GitHub disables scheduled workflows after 60 days without a commit; if that happens, re-enable it
in the Actions tab.

## 4. Writing content

Everything is edited in the Desk. Its **Overview** lists every draft and every `[writing prompt]`
still left in your copy. Nothing appears on the site until you tick **Published**.

- **Case Files**: dossier fields, reconstruction steps (attacker and defender view), findings,
  full write-up, Exhibit A image, report PDF.
- **Dispatches**: Markdown body. Link one to a Docket matter to show it under that matter.
- **The Docket**: matters (caption, details, proceedings), the ticker and "You be the judge".
- **Briefings, About, Settings**: the rest of the pages.

Markdown supports `## headings`, `- lists`, blank-line paragraphs and fenced code blocks.

## 5. Security and privacy

- If a feature changes what the site stores, sends or loads from elsewhere, update
  `src/pages/Privacy.jsx` (and its date) and the CSP in `index.html` in the same change.
- Every change to content is recorded in the Desk's **Security log**.
- Turn on MFA for your Supabase dashboard account and your GitHub account too.
- Never commit `.env`.
