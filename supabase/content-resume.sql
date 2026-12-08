-- ============================================================
-- Content from the résumé (Sep 2026). Run once in the SQL Editor.
-- Every change shows up in the Desk's Security log.
--   1. About → Path: experience, leadership, competitions, certifications.
--   2. Case files CF-01..CF-06: the canvas placeholders become the résumé
--      projects. Unpublished drafts only; published rows are not touched.
--   3. Home ticker and stats, Briefings, About story and languages:
--      placeholder claims replaced with résumé facts.
-- ============================================================

-- ---------- 1. PATH ----------
do $$
begin
  if exists (select 1 from experience) then
    raise notice 'SKIPPED experience: it already has rows. Edit them in the Desk → About → Path.';
  else
    insert into experience (sort, role, org, dates, description, bullets) values
    (1, 'Cybersecurity Operations Intern', 'Advanced Course in Engineering (ACE), Griffiss Institute · AFRL Rome Research Site', 'MAY – AUG 2026',
     'Eight advanced challenges across red teaming, malware reverse engineering, digital forensics, network security and cyber operations, each documented in a 35+ page technical report. Five simulated cyber operations and a 3-day capstone, with turns as JFACC and Deputy JFACC in the exercises; my team won the capstone. Graduated first in the cohort as Distinguished Graduate and received the Leader of Consequence Award.', '{}'),
    (2, 'President', 'Global Intelligence Association at UTSA', 'JAN 2026 – NOW',
     'Lead the student organization. Built its web portal and war game simulator.', '{}'),
    (3, 'Reader / Grader', 'College of AI, Cyber, and Computing, UTSA', 'SEP 2025 – NOW',
     'Grade computer science coursework for 200+ students to one consistent standard.', '{}'),
    (4, 'VICEROY Scholar', 'National VICEROY Cyber Competition', 'MAR 2026',
     'Gilded Guardian pre-qualifier: defended against a simulated cruise-missile swarm by analyzing RAFT leadership, telemetry and mesh-network traffic. Iron Vanguard, with UTSA’s Center for Infrastructure Assurance and Security: network analysis, cryptography and digital investigation challenges.', '{}'),
    (5, 'Data Research Analyst', 'University of Texas at San Antonio', 'APR – JUL 2025',
     'Built scripts and visual tools to track trends in research impact and funding, including DoW- and DOE-affiliated proposals.', '{}'),
    (6, 'Peer Educator', 'UTSA Academic Support Programs', 'AUG 2024 – JUL 2025',
     'Tutored 20+ students in calculus and programming, including student-athletes who came back for more.', '{}'),
    (7, 'Hacker Experience Officer', 'CodeQuantum, the Association for Computing Machinery at UTSA', 'SEP 2024 – MAY 2025', '', '{}'),
    (8, 'Co-President and Chair of the Board', 'Middle Eastern North African Student Association', 'JAN 2024 – MAY 2025', '', '{}'),
    (9, 'Technical Support Volunteer', 'Lebanese Red Cross Youth Center, Batroun, Lebanon', 'SEP 2022 – AUG 2023',
     'Supported internal communication systems and IT operations, plus logistics, training and emergency preparedness.', '{}');
  end if;

  if exists (select 1 from certifications) then
    raise notice 'SKIPPED certifications: it already has rows.';
  else
    insert into certifications (sort, title, issuer, status, issued, description) values
    (1, 'Empire Operations I', 'BC Security', 'Issued', '', ''),
    (2, 'CompTIA Security+ (SY0-701)', 'CompTIA', 'In progress', '', ''),
    (3, 'President’s List of Academic Excellence', 'UTSA', 'Issued', 'SP24 · FA24 · SP26', ''),
    (4, 'Diplôme d’Études en Langue Française A2', 'French Ministry of Education', 'Issued', '', ''),
    (5, 'Microsoft Office Specialist: Word, PowerPoint, Excel 2016', 'Microsoft', 'Issued', '', '');
  end if;
end $$;

-- ---------- 2. CASE FILES (drafts) ----------
update labs l set
  slug = v.slug, type = v.type, title = v.title, tools = v.tools, opened = v.opened, status = 'CLOSED',
  role = v.role, target = v.target, summary = v.summary,
  description = '', cover_url = '', report_url = '', tags = '{}', featured = false,
  steps = '[]'::jsonb, findings = '[]'::jsonb
from (values
  ('CF-01', 'red-team-network-pivoting', 'RED', 'Pivoting Back In', 'Sliver · SSH tunneling', 'Jul 2026',
   'Red team operator, ACE training exercise', 'Segmented Active Directory range, Windows + Linux',
   'Regained access to a segmented Active Directory environment by pivoting across Windows and Linux hosts with Sliver C2, SSH tunnels, port forwarding and credential-based lateral movement, then escalated privileges and kept C2 sessions alive across segments until every objective was met.'),
  ('CF-02', 'multi-stage-windows-loader', 'DFIR', 'A Loader in Stages', 'Ghidra · PyGhidra · FLARE-VM', 'Jul 2026',
   'Analyst, ACE challenge', 'Windows loader / backdoor, controlled lab',
   'Reverse engineered a multi-stage Windows loader and backdoor with static and dynamic analysis, tracing in-memory execution, persistence, staged payloads, host artifacts and C2-style traffic to back remediation recommendations.'),
  ('CF-03', 'rebuilding-corrupted-disks', 'DFIR', 'Rebuilding Corrupted Disks', 'Sleuth Kit', 'Feb 2026',
   '[Course or lab, your part]', 'Corrupted disk images, Windows + Linux filesystems',
   'Recovered evidence from corrupted disk images through partition reconstruction, filesystem and inode analysis, file carving and deleted-file recovery.'),
  ('CF-04', 'windows-xp-memory-forensics', 'DFIR', 'An XP Box, From Memory', 'Volatility · Nmap · Netcat', 'Feb 2026',
   '[Course or lab, your part]', 'Compromised Windows XP system',
   'Investigated a compromised Windows XP system through memory and the network: suspicious processes, IRC-based command and control, backdoor services and rootkit artifacts, reduced to indicators of compromise.'),
  ('CF-05', 'viceroy-gilded-guardian', 'BLUE', 'Gilded Guardian', 'Wireshark · Netcat · Python', 'Mar 2026',
   'VICEROY Scholar, national competition pre-qualifier', 'Simulated cruise-missile swarm',
   'Defended against a simulated cruise-missile swarm by analyzing RAFT leadership, telemetry and mesh-network traffic to work out how the swarm behaved and which defenses landed.'),
  ('CF-06', 'viceroy-iron-vanguard', 'BLUE', 'Iron Vanguard', 'Network analysis · cryptography · forensics', 'Mar 2026',
   'VICEROY Scholar, with UTSA CIAS', 'National competition challenge set',
   'Solved national competition challenges in network analysis, cryptography and digital investigation, recovering flags from forensic artifacts and system data.')
) as v (case_no, slug, type, title, tools, opened, role, target, summary)
where l.case_no = v.case_no and not l.published;

-- ---------- 3. PAGE TEXT ----------
update site_settings set value = value || $j${
  "ticker": [
    "ACE 2026 · Distinguished Graduate, first in the cohort",
    "GIA · President since January 2026",
    "VICEROY · Gilded Guardian and Iron Vanguard, March 2026"
  ],
  "stats": [
    {"value": "3.97", "label": "GPA · B.S. Computer Science, UTSA"},
    {"value": "1st", "label": "In the ACE 2026 cohort · Distinguished Graduate"},
    {"value": "EN · AR", "label": "Native · plus working French"},
    {"value": "GIA", "label": "President of the Global Intelligence Association at UTSA"}
  ]
}$j$::jsonb where key = 'home';

update site_settings set value = value || $j${
  "roles": [
    {"label": "Recruiter", "button": "Request résumé", "cta": "Graduating May 2027 · Open to internships",
     "points": [
       {"head": "Offense and forensics, both sides", "body": "Red teaming, malware reverse engineering and digital forensics at ACE (AFRL Rome Research Site), written up in eight 35+ page technical reports."},
       {"head": "First in the ACE cohort", "body": "Distinguished Graduate and the Leader of Consequence Award; my team won the capstone."},
       {"head": "3.97 GPA, two native languages", "body": "English and Arabic native, working French."}
     ]},
    {"label": "Collaborator", "button": "Start a project", "cta": "Building something? Let’s build it together",
     "points": [
       {"head": "War game simulator", "body": "Built the simulator that runs GIA’s war games."},
       {"head": "GIA web portal & newsroom", "body": "Built and run the GIA site; the newsroom is next."},
       {"head": "Scripts that save hours", "body": "Built the scripts and visual tools behind a UTSA research-funding analysis."}
     ]},
    {"label": "Fellow hacker", "button": "Say hi", "cta": "Trade notes, CTFs, or a good bug",
     "points": [
       {"head": "VICEROY", "body": "Gilded Guardian and Iron Vanguard, March 2026."},
       {"head": "Hack The Box", "body": "HTB-EB1BCAD53B. [Rank / machines once you want to show them.]"},
       {"head": "Code on GitHub", "body": "github.com/thebestsalad: tools, labs and write-ups."}
     ]}
  ]
}$j$::jsonb where key = 'briefings';

update site_settings set value = value || $j${
  "story": [
    "I was born in the United States and grew up in Lebanon. [The first time you wanted to know how something really worked.]",
    "I’m a computer science student at UTSA, concentrating in cybersecurity with a minor in digital forensics, graduating in May 2027. [What pulled you toward forensics specifically.]",
    "I’m president of the Global Intelligence Association at UTSA. I built its web portal and war game simulator, and I’m building its newsroom next. This summer I went through ACE at the Griffiss Institute and AFRL’s Rome Research Site and graduated first in my cohort. [Why you build things instead of just joining them.]",
    "Lately I’m drawn to where evidence meets the law: whether what a machine says can be trusted in a courtroom. [Where you want to be in five years.]"
  ],
  "languages": [
    {"name": "English", "level": "Native"},
    {"name": "Arabic", "level": "Native"},
    {"name": "French", "level": "Working proficiency · DELF A2"}
  ]
}$j$::jsonb where key = 'about';

-- Check
select 'experience' as t, count(*) from experience
union all select 'certifications', count(*) from certifications
union all select 'case files rewritten', count(*) from labs where case_no between 'CF-01' and 'CF-06' and slug in
  ('red-team-network-pivoting','multi-stage-windows-loader','rebuilding-corrupted-disks','windows-xp-memory-forensics','viceroy-gilded-guardian','viceroy-iron-vanguard');
