import { supabase } from './supabase'
import snapshot from './snapshot.json'

// ---------------- SEED (fallback when Supabase not configured) ----------------
export const SEED = {
  settings: {
    profile: {
      name: 'Cesar K. Diab',
      headline: 'Cybersecurity & Digital Forensics',
      tagline: 'DFIR, malware analysis, and network security. Evidence-first, report-driven.',
      bio: 'CS undergraduate at UTSA (Cybersecurity concentration, Digital Forensics minor, May 2027). Hands-on with memory forensics, malware triage, packet analysis, and blue-team operations. Currently researching AI forensic evidence admissibility under proposed FRE 707.',
      location: 'San Antonio, Texas',
      email: 'cesarkdiab@gmail.com',
      avatar_url: '/headshot.jpg',
      resume_url: '',
      links: [
        { label: 'GitHub', url: 'https://github.com/thebestsalad' },
        { label: 'LinkedIn', url: 'https://www.linkedin.com/in/cesar-diab' }
      ]
    },
    about: {
      body: 'I work at the intersection of cybersecurity and digital forensics: acquiring evidence, reconstructing incidents, and writing reports that hold up to scrutiny. Coursework and lab work span memory forensics with Volatility, malware reverse engineering, libpcap tooling in C, and hardening competitions. I also build and run production web infrastructure.',
      skills: {
        Security: ['Network Security', 'Web App Security', 'Threat Modeling', 'Incident Response', 'OSINT'],
        'Digital Forensics': ['Volatility', 'Autopsy/Sleuth Kit', 'FTK Imager', 'Wireshark', 'Chain of Custody'],
        'Malware Analysis': ['Static/Dynamic Triage', 'ConfuserEx2 Deobfuscation', 'YARA (familiar)', 'Sandboxing'],
        Programming: ['Python', 'C', 'Java', 'JavaScript/TypeScript', 'SQL'],
        'Systems & Tools': ['Kali/Debian', 'Bash', 'tcpdump', 'Git', 'Docker', 'Burp Suite', 'Metasploit']
      },
      languages: [
        { name: 'English', level: 'Native' },
        { name: 'Arabic', level: 'Native' },
        { name: 'French', level: 'Intermediate' }
      ],
      education: {
        school: 'The University of Texas at San Antonio',
        degree: 'B.S. Computer Science — Cybersecurity concentration, Digital Forensics minor',
        grad: 'May 2027',
        gpa: '3.97'
      }
    }
  },
  experience: [
    {
      id: 'seed-e1',
      org: 'UTSA Department of Computer Science',
      role: 'Student Grader',
      dates: 'Sep 2025 – Present',
      bullets: [
        'Evaluate student assignments for accuracy and rubric alignment',
        'Collaborate with faculty to clarify grading criteria and expectations',
        'Maintain precise records to ensure timely score submissions'
      ],
      description: '',
      files: [],
      sort: 1
    },
    {
      id: 'seed-e2',
      org: 'University of Texas at San Antonio',
      role: 'Data Research Analyst',
      dates: 'Apr 2025 – Jul 2025',
      bullets: [
        'Analyzed faculty output, citations, and funding data for strategy',
        'Built scripts and visuals for H-index and funding trend analysis',
        'Tracked DoD/DOE proposals using Excel and Python'
      ],
      sort: 2
    },
    {
      id: 'seed-e3',
      org: 'UTSA Academic Support Programs',
      role: 'Peer Educator (Floor & Athletic Tutor)',
      dates: 'Aug 2024 – Jul 2025',
      bullets: [
        'Tutored 20+ students in Calculus and Programming with strong feedback',
        'Explained complex concepts and study tactics for higher performance',
        'Earned repeat requests from student-athletes for clarity beyond class'
      ],
      sort: 3
    }
  ],
  certifications: [
    {
      id: 'seed-c1',
      title: 'CompTIA Security+ (SY0-701)',
      issuer: 'CompTIA',
      status: 'In progress',
      issued: '',
      description: 'Core security certification covering threat types, architecture, operations, and governance. Studying with Professor Messer materials.',
      credential_url: '',
      image_url: '',
      files: [],
      sort: 1
    },
    {
      id: 'seed-c2',
      title: 'Microsoft Office Specialist',
      issuer: 'Microsoft',
      status: 'Issued',
      issued: '2023',
      description: '',
      credential_url: '',
      image_url: '',
      files: [],
      sort: 2
    }
  ]
}

// ---------------- FALLBACK ----------------
// Supabase down or paused -> last snapshot of live content (scripts/snapshot.mjs) -> seed.
// The seed holds only real profile facts; case files and dispatches have no seed.
const mergeSettings = (base, rows = []) => {
  const out = { ...base }
  for (const row of rows) out[row.key] = { ...out[row.key], ...row.value }
  return out
}
export const FALLBACK = { labs: [], dispatches: [], matters: [], ...SEED, ...snapshot, settings: mergeSettings(SEED.settings, snapshot.settings) }

// Case-file type colours (dots, labels, filters).
// A case's Tools field ("Sliver · SSH tunneling") as separate tools, for filters, the board and About.
export const toolsOf = (c) => (c?.tools || '').split(/\s*[·•,;|]\s*/).map((t) => t.trim()).filter(Boolean)
// "A · B · C +4": the first n tools, then how many more. Cards show this; the case page lists them all.
export const toolsBrief = (c, n = 3) => {
  const all = toolsOf(c)
  return all.slice(0, n).join(' · ') + (all.length > n ? ` +${all.length - n}` : '')
}
export const sameTool = (a, b) => a.toLowerCase() === b.toLowerCase()
// Every tool across the cases, most used first: [{ tool, count }]
export function toolIndex(cases) {
  const seen = new Map()
  for (const c of cases) for (const t of toolsOf(c)) {
    const k = t.toLowerCase()
    seen.set(k, { tool: seen.get(k)?.tool || t, count: (seen.get(k)?.count || 0) + 1 })
  }
  return [...seen.values()].sort((a, b) => b.count - a.count || a.tool.localeCompare(b.tool))
}

// CSS variables, so each theme picks a readable shade (index.css).
export const TAG_COLORS = { RED: 'var(--tag-red)', BLUE: 'var(--tag-blue)', DFIR: 'var(--tag-dfir)', HW: 'var(--tag-hw)', BUILD: 'var(--tag-build)' }

// ---------------- FETCHERS ----------------
// Falls back only when Supabase errors. An empty result is real ("nothing published"),
// except for tables whose seed holds real facts (emptyFallsBack).
async function safeQuery(fn, fallback, emptyFallsBack = false) {
  if (!supabase) return fallback
  try {
    const { data, error } = await fn()
    if (error) throw error
    return emptyFallsBack && !data?.length ? fallback : data
  } catch (e) {
    console.warn('[data] falling back to snapshot:', e.message)
    return fallback
  }
}

export async function getSettings() {
  if (!supabase) return FALLBACK.settings
  try {
    const { data, error } = await supabase.from('site_settings').select('key,value')
    if (error) throw error
    return data?.length ? mergeSettings(SEED.settings, data) : FALLBACK.settings
  } catch (e) {
    console.warn('[data] settings fallback:', e.message)
    return FALLBACK.settings
  }
}

// Case files live in the labs table.
export const getCases = () =>
  safeQuery(
    () => supabase.from('labs').select('*').eq('published', true).order('case_no'),
    FALLBACK.labs
  )

export const getCase = async (slug) => (await getCases()).find((c) => c.slug === slug) || null

export const getDispatches = () =>
  safeQuery(
    () =>
      supabase
        .from('dispatches')
        .select('*')
        .eq('published', true)
        .order('published_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false }),
    FALLBACK.dispatches
  )

export const getDispatch = async (slug) => (await getDispatches()).find((d) => d.slug === slug) || null

// Docket matters: the lead (featured) first, then by sort.
export const getMatters = () =>
  safeQuery(
    () =>
      supabase
        .from('docket_matters')
        .select('*')
        .eq('published', true)
        .order('featured', { ascending: false })
        .order('sort'),
    FALLBACK.matters
  )

export const getExperience = () =>
  safeQuery(() => supabase.from('experience').select('*').order('sort'), FALLBACK.experience, true)

export const getCertifications = () =>
  safeQuery(() => supabase.from('certifications').select('*').order('sort'), FALLBACK.certifications, true)

// Seeded copy carries writing prompts like "[Your part, in one line.]".
// Strip them from public prose; an all-prompt string becomes '' (callers hide it).
export const clean = (text = '') => text.replace(/\s*\[[^\]]*\]/g, '').trim()

export const formatDate = (d) =>
  d ? new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''
