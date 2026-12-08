-- Education section: concentration/minor and coursework from the résumé.
-- Run once in the SQL Editor (or fill the same fields in Desk → About → Page → Education).
update site_settings
   set value = jsonb_set(value, '{education}', coalesce(value -> 'education', '{}'::jsonb) || $j${
     "focus": "Concentration in Cyber Security, Minor in Digital Forensics",
     "coursework": [
       "Computer and Info Security",
       "Unix & Network Security",
       "Digital Forensics I",
       "Intrusion Detection & Incident Response",
       "Cybercrime Investigation Principles",
       "Cyber Law and Legal Systems",
       "Operating Systems"
     ]
   }$j$::jsonb)
 where key = 'about';

select value -> 'education' as education from site_settings where key = 'about';
