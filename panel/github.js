// What GitHub shows about me to everybody. No key needed.
const ME = 'harshbhx';
const MERGED = `author:${ME} type:pr is:merged -user:${ME} -user:dualmindlabs -user:DhairyaPatel-Devloper`; // other people's projects only

async function ask(url, headers = {}) {
  const r = await fetch(url, { headers: { 'user-agent': `${ME}-panel`, ...headers }, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} said ${r.status}`);
  return r;
}

/** The green squares from my profile, oldest first: [{ date, count }]. Private work is in there too, as a number. */
export async function squares() {
  try {
    return readSquares(await (await ask(`https://github.com/users/${ME}/contributions`, { 'x-requested-with': 'XMLHttpRequest' })).text());
  } catch (why) {
    console.warn(JSON.stringify({ event: 'squares_from_backup', why: String(why) }));
    return (await (await ask(`https://github-contributions-api.jogruber.de/v4/${ME}?y=last`)).json()).contributions; // reads the same page
  }
}

export function readSquares(html) {
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  const counts = new Map();
  for (const [, tag, text] of html.matchAll(/<tool-tip([^>]*)>([^<]*)/g)) counts.set(attr(tag, 'for'), Number(text.trim().match(/^[\d,]+/)?.[0].replaceAll(',', '') ?? 0));
  const days = [...html.matchAll(/<td[^>]*\sdata-date="[^>]*>/g)].map(([tag]) => ({ date: attr(tag, 'data-date'), count: counts.get(attr(tag, 'id')) ?? 0 }));
  if (days.length < 300) throw new Error(`only ${days.length} squares on the page`);
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

export function sumUp(all) {
  const year = all.slice(-365);
  let run = 0;
  let streak = 0;
  for (const d of year) streak = Math.max(streak, (run = d.count ? run + 1 : 0));
  return { days: year.filter((d) => d.count).length, streak, latest: year.findLast((d) => d.count) };
}

export async function lastPush() {
  const events = await (await ask(`https://api.github.com/users/${ME}/events/public?per_page=100`)).json();
  const push = events.find((e) => e.type === 'PushEvent');
  if (!push) throw new Error('no push in the public feed');
  return Date.parse(push.created_at);
}

export async function mergedPulls() {
  const r = await (await ask(`https://api.github.com/search/issues?per_page=1&q=${encodeURIComponent(MERGED)}`)).json();
  if (!r.total_count || r.incomplete_results) throw new Error('the search gave only a part');
  return r.total_count;
}
