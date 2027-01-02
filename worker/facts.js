// What the Worker finds out by itself, every ten minutes. All of it is public, so it needs no key.
const ME = 'harshbhx';
const REPO = `https://github.com/${ME}/${ME}`;
const MERGED = `author:${ME} type:pr is:merged -user:${ME} -user:dualmindlabs -user:DhairyaPatel-Devloper`; // other people's projects only

// One lamp for every project in my README, in the same order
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

async function ask(url, headers = {}) {
  const r = await fetch(url, { headers: { 'user-agent': `${ME}-readme`, ...headers }, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} said ${r.status}`);
  return r;
}

async function answers(url) {
  for (let i = 0; i < 2; i++) { // one miss can be bad luck
    try {
      const r = await fetch(url, { headers: { 'user-agent': `${ME}-readme` }, signal: AbortSignal.timeout(10_000) });
      await r.body?.cancel();
      if (r.ok || r.headers.has('cf-mitigated')) return true; // the second one is my own firewall asking if this is a robot. It is
    } catch {} // no answer, same as down
  }
  return false;
}

/** true or false for every project */
export const online = () => Promise.all(PROJECTS.map(answers));

/** My newest green square, like "2027-01-01 00026". Commits in private repos are in there too, as a number. */
export async function square() {
  return newestSquare(await (await ask(`https://github.com/users/${ME}/contributions`, { 'x-requested-with': 'XMLHttpRequest' })).text());
}

export function newestSquare(html) {
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  const counts = new Map();
  for (const [, tag, text] of html.matchAll(/<tool-tip([^>]*)>([^<]*)/g)) counts.set(attr(tag, 'for'), Number(text.trim().match(/^[\d,]+/)?.[0].replaceAll(',', '') ?? 0));
  const days = [...html.matchAll(/<td[^>]*\sdata-date="[^>]*>/g)].map(([tag]) => [attr(tag, 'data-date'), counts.get(attr(tag, 'id')) ?? 0]);
  const newest = days.filter(([, count]) => count).sort().at(-1);
  if (!newest) throw new Error(`no green square in ${days.length} days`);
  return `${newest[0]} ${String(newest[1]).padStart(5, '0')}`;
}

/** The newest pull request of mine that somebody merged, and how many there are by now: { repo, at, count } */
export async function merge() {
  const { items, total_count: count } = await (await ask(`https://api.github.com/search/issues?per_page=50&sort=updated&order=desc&q=${encodeURIComponent(MERGED)}`)).json();
  return { ...newestMerge(items), count };
}

export function newestMerge(items) {
  const all = items.map((i) => ({ repo: i.repository_url.split('/').at(-1), at: Date.parse(i.pull_request.merged_at) })).filter((m) => m.at);
  if (!all.length) throw new Error('no merged pull request');
  return all.reduce((a, b) => (b.at > a.at ? b : a));
}

/** What the job on GitHub wrote down: everybody who carved their name, and my exact last commit. Read from the newest commit on purpose, a normal link can be five minutes old. */
export async function notes() {
  const refs = await (await ask(`${REPO}.git/info/refs?service=git-upload-pack`)).text();
  const commit = refs.match(/([0-9a-f]{40}) refs\/heads\/panel\b/)?.[1];
  if (!commit) throw new Error('the panel branch is gone');
  return (await ask(`https://raw.githubusercontent.com/${ME}/${ME}/${commit}/numbers.json`)).json();
}

/** Puts what we knew and what we found together. What gave no answer keeps its old value. */
export function sumUp(old, found, now) {
  const { online: up, square: dark, merge: pr, notes: job } = found;
  const facts = { ...old, asked: now };
  if (up?.some(Boolean)) facts.up = up; // all dark at once means the trouble is on this side
  if (job?.names) facts.names = job.names;
  for (const m of [pr, job?.merge]) if (m?.at > (facts.merge?.at ?? 0)) facts.merge = { repo: m.repo, at: m.at };
  if (pr?.count) facts.merged = Math.max(old.merged ?? 0, pr.count); // GitHub's search sometimes misses a few
  let last = old.last ?? 0;
  if (job?.last) last = Math.max(last, job.last);
  if (dark) {
    // My square got darker since the last look, so I did commit, somewhere in between
    if (old.square && dark > old.square) last = Math.max(last, Math.round((old.asked + now) / 2));
    facts.square = dark;
  }
  facts.last = Math.min(last, now);
  return facts;
}
