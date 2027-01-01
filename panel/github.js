// What GitHub and npm show to everybody. No key needed.
const ME = 'harshbhx';
const MERGED = `author:${ME} type:pr is:merged -user:${ME} -user:dualmindlabs -user:DhairyaPatel-Devloper`; // other people's projects only
const FIXED_IN = [8, 72, 2]; // the first typescript-eslint with my fix, github.com/typescript-eslint/typescript-eslint/pull/13104

async function ask(url, headers = {}) {
  const r = await fetch(url, { headers: { 'user-agent': `${ME}-panel`, ...headers }, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} said ${r.status}`);
  return r;
}

/** Downloads in the last seven days, counting only the versions that have my fix in them. */
export async function weekOfDownloads() {
  const { downloads } = await (await ask('https://api.npmjs.org/versions/@typescript-eslint%2Feslint-plugin/last-week')).json();
  return sumFrom(FIXED_IN, downloads);
}

export function sumFrom([major, minor, patch], downloads) {
  let sum = 0;
  for (const [version, n] of Object.entries(downloads)) {
    const [a, b, c] = version.split('.').map(Number); // test versions like 8.72.3-alpha.1 give NaN and don't count
    if (a > major || (a === major && (b > minor || (b === minor && c >= patch)))) sum += Number.isNaN(c) ? 0 : n;
  }
  if (!sum) throw new Error('npm gave no numbers');
  return sum;
}

export async function mergedPulls() {
  const r = await (await ask(`https://api.github.com/search/issues?per_page=1&q=${encodeURIComponent(MERGED)}`)).json();
  if (!r.total_count || r.incomplete_results) throw new Error('the search gave only a part');
  return r.total_count;
}

/** When I last pushed to a public repo. */
export async function lastPush() {
  const events = await (await ask(`https://api.github.com/users/${ME}/events/public?per_page=100`)).json();
  const push = events.find((e) => e.type === 'PushEvent');
  if (!push) throw new Error('no push in the public feed');
  return Date.parse(push.created_at);
}

/** My newest green square: { date, count }. Commits in private repos are in there too, as a number. */
export async function newestSquare() {
  let all;
  try {
    all = readSquares(await (await ask(`https://github.com/users/${ME}/contributions`, { 'x-requested-with': 'XMLHttpRequest' })).text());
  } catch (why) {
    console.warn(JSON.stringify({ event: 'squares_from_backup', why: String(why) }));
    all = (await (await ask(`https://github-contributions-api.jogruber.de/v4/${ME}?y=last`)).json()).contributions; // reads the same page
  }
  const newest = all.findLast((d) => d.count);
  if (!newest) throw new Error('no green square at all');
  return newest;
}

export function readSquares(html) {
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  const counts = new Map();
  for (const [, tag, text] of html.matchAll(/<tool-tip([^>]*)>([^<]*)/g)) counts.set(attr(tag, 'for'), Number(text.trim().match(/^[\d,]+/)?.[0].replaceAll(',', '') ?? 0));
  const days = [...html.matchAll(/<td[^>]*\sdata-date="[^>]*>/g)].map(([tag]) => ({ date: attr(tag, 'data-date'), count: counts.get(attr(tag, 'id')) ?? 0 }));
  if (days.length < 300) throw new Error(`only ${days.length} squares on the page`);
  return days.sort((a, b) => a.date.localeCompare(b.date));
}
