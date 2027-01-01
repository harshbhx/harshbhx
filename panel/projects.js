// The lamps on the panel, one for each project in my README. Every hour the Worker opens them all and looks who answers.
export const PROJECTS = [
  'https://ratchet.dualmindlab.tech',
  'https://tarang-fm.dualmindlab.tech',
  'https://halo.dualmindlab.tech',
  'https://arena.dualmindlab.tech',
  'https://probate.dualmindlab.tech',
  'https://purna.byharsh.cv',
  'https://isle-of-maybe.dualmindlab.tech',
  'https://gavel.dualmindlab.tech',
  'https://modscrim.dualmindlab.tech',
  'https://elf.byharsh.cv',
  'https://stowaway.byharsh.cv',
  'https://404.byharsh.cv',
  'https://pixelproof.dualmindlab.tech',
];

async function answers(url) {
  for (let i = 0; i < 2; i++) { // one miss can be bad luck
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'harshbhx-panel' }, signal: AbortSignal.timeout(10_000) });
      await r.body?.cancel();
      if (r.ok || r.headers.has('cf-mitigated')) return true; // the second one is my own firewall asking if this is a robot. It is
    } catch {} // no answer, same as down
  }
  return false;
}

/** true or false for every project, in the same order */
export const whoIsUp = () => Promise.all(PROJECTS.map(answers));
