-- ============================================================
-- v3 "Hybrid site" migration — run once in Supabase SQL Editor,
-- after schema.sql. Safe to re-run: seeds never overwrite your edits.
--   * labs become case files (case_no, type, steps, findings, …)
--   * new dispatches table (stories, Docket filings)
--   * site_settings gains home / briefings / docket / about content
-- Seeded case files and dispatches are UNPUBLISHED drafts: visible only
-- in the admin until you publish each one with real content.
-- ============================================================

-- ---------- CASE FILES (labs table) ----------
alter table labs add column if not exists case_no    text unique;           -- CF-01
alter table labs add column if not exists type       text default 'BUILD'
  check (type in ('RED', 'BLUE', 'DFIR', 'HW', 'BUILD'));
alter table labs add column if not exists tools      text default '';
alter table labs add column if not exists opened     text default '';       -- free text: "2025", "[DATE]"
alter table labs add column if not exists status     text default 'CLOSED'
  check (status in ('CLOSED', 'IN PROGRESS'));
alter table labs add column if not exists role       text default '';
alter table labs add column if not exists target     text default '';
alter table labs add column if not exists report_url text default '';
-- steps: [{phase, red:{title,text,pane,code}, blue:{title,text,pane,code}}]
alter table labs add column if not exists steps      jsonb default '[]'::jsonb;
-- findings: [{severity, title, impact}]
alter table labs add column if not exists findings   jsonb default '[]'::jsonb;

-- ---------- DISPATCHES ----------
create table if not exists dispatches (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  kicker text default '',            -- "FIELD REPORT · IOT", "EXPLAINER"
  title text not null,
  deck text default '',              -- one-line standfirst
  body text default '',              -- markdown-lite, same as case files
  cover_url text default '',
  read_time text default '',
  docket boolean default false,      -- shows under The Docket → Filings
  featured boolean default false,    -- lead story on Home
  published boolean default false,
  published_at date,
  created_at timestamptz not null default now()
);
alter table dispatches enable row level security;
drop policy if exists "public read dispatches" on dispatches;
create policy "public read dispatches" on dispatches for select
  using (published = true or auth.role() = 'authenticated');
drop policy if exists "admin write dispatches" on dispatches;
create policy "admin write dispatches" on dispatches for all to authenticated
  using (true) with check (true);

-- ---------- SETTINGS CONTENT ----------
-- On conflict, keys you already saved win over these defaults.
insert into site_settings (key, value) values
('home', $j${
  "ticker": [
    "IoT — Command injection on an ESP32 setup page",
    "BUILD — GIA newsroom in progress",
    "MALWARE — ConfuserEx2, layer by layer"
  ],
  "hero_media_url": "",
  "hero_words": ["Forensics.", "Offense.", "Proof."],
  "intro": "I take systems apart to learn how they fail, then report what happened when they do.",
  "intro_muted": "Digital forensics, offensive security, and the law that decides whether any of it counts.",
  "stats": [
    {"value": "3.97", "label": "GPA · B.S. Computer Science, UTSA"},
    {"value": "2027", "label": "Graduating May · Cyber + Forensics"},
    {"value": "EN · AR", "label": "Native · plus working French"},
    {"value": "GIA", "label": "President of the Global Intelligence Association at UTSA"}
  ]
}$j$::jsonb),
('briefings', $j${
  "roles": [
    {"label": "Recruiter", "cta": "Graduating May 2027 · Open to internships", "button": "Request résumé", "points": [
      {"head": "DFIR + offense, both sides", "body": "Forensics coursework and minor, plus red team training through the ACE program."},
      {"head": "Ships real infrastructure", "body": "Built and runs the GIA web portal, including its security monitoring and admin tooling."},
      {"head": "3.97 GPA, two native languages", "body": "English and Arabic native, working French."}]},
    {"label": "Collaborator", "cta": "Building something? Let’s build it together", "button": "Start a project", "points": [
      {"head": "War game simulator", "body": "Built the simulator that runs GIA’s war games."},
      {"head": "GIA web portal & newsroom", "body": "Built and run the GIA site; the newsroom is next."},
      {"head": "Analytics lab", "body": "Helped stand up the analytics lab. [One line on your part.]"}]},
    {"label": "Fellow hacker", "cta": "Trade notes, CTFs, or a good bug", "button": "Say hi", "points": [
      {"head": "Hack The Box", "body": "HTB-EB1BCAD53B. [Rank / machines once you want to show them.]"},
      {"head": "Hardware & IoT", "body": "ESP32 command injection, malicious OTA, RISC-V on an FPGA."},
      {"head": "Code on GitHub", "body": "github.com/thebestsalad — tools, labs and write-ups."}]}
  ]
}$j$::jsonb),
('docket', $j${
  "show_ticker": true,
  "ticker": [
    "RULE 707 — Committee declines to advance (May 2026)",
    "DEEPFAKES — Authentication stays on the committee’s agenda"
  ],
  "lead": {
    "caption": "IN RE: PROPOSED FEDERAL RULE OF EVIDENCE 707,",
    "subcaption": "Machine-Generated Evidence",
    "body_label": "Advisory Comm. on Evidence Rules",
    "comments_closed": "Feb 16, 2026",
    "status": "Not advanced (May 2026)",
    "status_as_of": "[DATE]",
    "dispatch_slug": "when-the-witness-is-a-machine"
  },
  "timeline": [
    {"date": "MAY 2025", "text": "Advisory committee votes 8–1 to publish Rule 707; DOJ dissents.", "highlight": false},
    {"date": "AUG 2025", "text": "Proposed rule published for public comment.", "highlight": false},
    {"date": "JAN 2026", "text": "Public hearings on Rule 707 testimony.", "highlight": false},
    {"date": "FEB 2026", "text": "Comment period closes Feb 16.", "highlight": false},
    {"date": "MAY 2026", "text": "Committee declines to advance the rule; sent back for revision.", "highlight": true}
  ],
  "hypotheticals": [
    {"caption": "EXHIBIT 1 · STATE v. DOE (HYPOTHETICAL)", "short": "AI report naming a device, no expert",
     "facts": "The prosecution offers an AI tool’s report naming the defendant’s laptop as the source of an intrusion. No expert will explain how the tool reached that conclusion.",
     "key": "MORE", "answer": "needs foundation",
     "why": "This is an expert-style opinion produced by a machine. Courts will want to know the data it used, whether its method is reliable and whether it was applied properly — the questions Rule 702 asks of human experts and that proposed Rule 707 would have asked of machines. Without that showing, exclusion is the likely result."},
    {"caption": "EXHIBIT 2 · DOE v. ROE (HYPOTHETICAL)", "short": "Video challenged as a deepfake",
     "facts": "A plaintiff offers phone video of the defendant at the scene. The defense says it is a deepfake and points to frame artifacts around the face.",
     "key": "MORE", "answer": "needs foundation",
     "why": "The fight is over authenticity under Rule 901: is the video what it claims to be? A credible deepfake challenge usually means metadata, device extraction and forensic examination before a court lets a jury see it."},
    {"caption": "EXHIBIT 3 · UNITED STATES v. ROE (HYPOTHETICAL)", "short": "Hash-verified disk image with examiner",
     "facts": "A certified examiner testifies about a disk image of the defendant’s drive. Acquisition and verification hashes match, and the chain of custody is documented.",
     "key": "ADMIT", "answer": "admit",
     "why": "A qualified human expert is on the stand, so Rule 702 applies directly, and matching hashes plus a clean chain of custody support authenticity. Weight is for the jury; admissibility is strong."}
  ]
}$j$::jsonb),
('about', $j${
  "greetings": {"EN": "Hi, I’m Cesar.", "AR": "مرحباً، أنا سيزار.", "FR": "Salut, je suis Cesar."},
  "portrait_url": "",
  "story": [
    "[Opening line in your own voice — where you come from and the first time you wanted to know how something really worked.]",
    "I’m a computer science student at UTSA, concentrating in cybersecurity with a minor in digital forensics, graduating in May 2027. [What pulled you toward forensics specifically.]",
    "I’m president of the Global Intelligence Association at UTSA. I built its web portal and war game simulator, and I’m building its newsroom next. I also train with the ACE program. [Why you build things instead of just joining them.]",
    "Lately I’m drawn to where evidence meets the law — whether what a machine says can be trusted in a courtroom. [Where you want to be in five years.]"
  ],
  "off_clock": [
    {"label": "[Something you do for fun]", "image_url": ""},
    {"label": "[A place that matters to you]", "image_url": ""},
    {"label": "[What you’re reading or watching]", "image_url": ""}
  ]
}$j$::jsonb)
on conflict (key) do update set value = excluded.value || site_settings.value, updated_at = now();

-- ---------- SEED: CASE FILES ----------
insert into labs (case_no, slug, type, title, tools, opened, status, summary, published, featured, target, role, steps, findings) values
('CF-01', 'esp32-setup-page', 'RED', 'No place like 192.168.4.1', 'ESP32 · OTA', '[YEAR]', 'CLOSED',
 'Command injection through a microcontroller’s setup page, then a firmware update channel that installed anything it was handed.',
 false, false, 'ESP32 web config + OTA', '[Solo / team, your part]',
 $j$[
  {"phase": "RECON",
   "red":  {"title": "Join its network", "text": "The board stands up its own access point for setup. Connecting to it puts you on the same network as its web server.", "pane": "attacker@kali", "code": "$ nmap -sV 192.168.4.1\nPORT   STATE SERVICE\n80/tcp open  http\n\n[paste your real output here]"},
   "blue": {"title": "Open by design", "text": "A setup network with no password, or a default one, hands every nearby device a path to the admin page.", "pane": "defender notes", "code": "- Require a unique setup password\n- Turn the setup AP off after provisioning\n- Limit how long setup mode stays open"}},
  {"phase": "DISCOVERY",
   "red":  {"title": "Read the form", "text": "The config page posts settings straight to the device. One field’s value ends up somewhere it gets executed.", "pane": "burp · request", "code": "POST /save HTTP/1.1\nHost: 192.168.4.1\n\n[field]=[value]\n\n[sanitized request from report]"},
   "blue": {"title": "Trusting input", "text": "Form values were passed along without validation or escaping.", "pane": "defender notes", "code": "- Validate against an allow-list\n- Never build commands from user input\n- Log and reject malformed fields"}},
  {"phase": "EXPLOIT",
   "red":  {"title": "Make it run", "text": "A crafted value turns a settings update into a command the device runs for you.", "pane": "attacker@kali", "code": "[payload redacted on public site]\n\n→ device executes attacker-controlled input"},
   "blue": {"title": "Signal to watch", "text": "Unexpected behavior after a config save is the tell. Without logging, nobody would see it.", "pane": "defender notes", "code": "- Record config changes with source\n- Alert on unusual post-save behavior"}},
  {"phase": "PERSIST",
   "red":  {"title": "Own the firmware", "text": "The update endpoint accepted firmware without checking who signed it, so a modified image stuck.", "pane": "attacker@kali", "code": "[OTA upload step redacted]\n\nupdate accepted · device rebooted\nmodified firmware running"},
   "blue": {"title": "Sign everything", "text": "Unsigned OTA means anyone who reaches the endpoint can replace the device’s brain.", "pane": "defender notes", "code": "- Enable secure boot + signed OTA\n- Authenticate the update endpoint\n- Roll back on failed verification"}},
  {"phase": "REPORT",
   "red":  {"title": "Prove it", "text": "Every step captured with evidence and timestamps, so the finding holds up to someone who wasn’t there.", "pane": "report", "code": "Findings ........ [n] · [severity]\nEvidence ........ [n] artifacts\nHashes .......... recorded\nStatus .......... [disclosed / lab]"},
   "blue": {"title": "Fix order", "text": "Close the injection first, then lock down updates, then shrink the setup window.", "pane": "remediation", "code": "1. Input validation on /save\n2. Signed OTA + secure boot\n3. Setup AP hardening"}}
 ]$j$::jsonb,
 $j$[
  {"severity": "[SEVERITY]", "title": "Command injection in the setup form", "impact": "[One-line impact and root cause from your report.]"},
  {"severity": "[SEVERITY]", "title": "Unsigned OTA firmware accepted", "impact": "[One-line impact and root cause from your report.]"}
 ]$j$::jsonb),
('CF-02', 'breaking-confuserex2', 'DFIR', 'Breaking ConfuserEx2', '.NET · dnSpy', '[YEAR]', 'CLOSED',
 'Peeling back a .NET obfuscator layer by layer, and turning it into teaching material for the next analyst.', false, false, '', '', '[]', '[]'),
('CF-03', 'overflow-on-vexriscv', 'HW', 'Overflow on VexRiscv', 'FPGA · RISC-V', '[YEAR]', 'CLOSED',
 'A buffer overflow on a RISC-V soft core, and the physical memory protection that shuts it down.', false, false, '', '', '[]', '[]'),
('CF-04', 'operation-concord-dawn', 'RED', 'Operation Concord Dawn', 'ACE · RT2', '[YEAR]', 'CLOSED',
 'An ACE red team exercise written up end to end: recon, initial access, post-exploitation and the report.', false, false, '', '', '[]', '[]'),
('CF-05', 'memory-reconstructed', 'BLUE', 'Memory, reconstructed', 'Volatility 3', '[YEAR]', 'CLOSED',
 'Rebuilding an incident from a RAM image: processes, injected code and the network trail they left.', false, false, '', '', '[]', '[]'),
('CF-06', 'packets-in-c', 'BLUE', 'Packets in C', 'libpcap', '[YEAR]', 'CLOSED',
 'A capture and parsing tool written from scratch for network forensics work.', false, false, '', '', '[]', '[]'),
('CF-07', 'war-game-simulator', 'BUILD', 'War Game Simulator', '[stack]', '[YEAR]', 'CLOSED',
 'The simulator behind GIA’s war games: scenarios, teams and turns run in the browser.', false, false, '', '', '[]', '[]'),
('CF-08', 'gia-web-portal', 'BUILD', 'GIA Web Portal', 'Next.js · Supabase', '[YEAR]', 'CLOSED',
 'The Global Intelligence Association at UTSA’s site, with its own security monitoring, audit log and admin tooling.', false, false, '', '', '[]', '[]'),
('CF-09', 'gia-newsroom', 'BUILD', 'GIA Newsroom', '[stack]', '[YEAR]', 'IN PROGRESS',
 'An editorial newsroom for GIA, with breaking news as the lead story. In progress.', false, false, '', '', '[]', '[]')
on conflict (slug) do nothing;

-- ---------- SEED: DISPATCHES ----------
insert into dispatches (slug, kicker, title, deck, docket, featured, published) values
('when-the-witness-is-a-machine', 'FROM THE DOCKET · AI EVIDENCE', 'When the witness is a machine',
 'Proposed Rule 707 would have held AI output to the same bar as expert testimony. The committee stopped short. What that leaves for the people who authenticate it.', true, true, false),
('what-a-setup-page-taught-me', 'FIELD REPORT · IOT', 'What a setup page taught me about trust', 'The write-up behind case file CF-01.', false, false, false),
('teaching-confuserex2', 'MALWARE', 'Teaching ConfuserEx2', 'Turning a deobfuscation grind into a lesson plan.', false, false, false),
('memory-protection-by-breaking-it', 'HARDWARE', 'Memory protection, explained by breaking it', 'Notes from the VexRiscv challenge.', false, false, false),
('rule-707-plain-english', 'EXPLAINER', 'Rule 707 in plain English: what it would have changed', '', true, false, false),
('case-analysis-placeholder', 'CASE ANALYSIS', '[A real case where digital or AI evidence was challenged]', '', true, false, false),
('deepfakes-rule-901', 'COMMENTARY', '[Your take on deepfakes and Rule 901 authentication]', '', true, false, false)
on conflict (slug) do nothing;

-- ---------- CLEANUP ----------
delete from lab_categories where name = 'test';
