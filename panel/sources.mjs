// Where the numbers come from.
const ME = 'harshbhx';
const MERGED = `author:${ME} type:pr is:merged -user:${ME} -user:dualmindlabs -user:DhairyaPatel-Devloper`; // other people's projects only

async function ask(url, options = {}) {
  const r = await fetch(url, { ...options, headers: { 'user-agent': `${ME}-panel`, ...options.headers }, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} said ${r.status}`);
  return r;
}

async function github(path, body) {
  const token = process.env.GITHUB_TOKEN;
  const r = await ask(`https://api.github.com/${path}`, { headers: token ? { authorization: `Bearer ${token}` } : {}, ...(body && { method: 'POST', body: JSON.stringify(body) }) });
  return r.json();
}

/** Views since January 2027. A tiny picture at the end of my README counts them, and only GitHub's own picture loader adds to it. */
export async function newViews() {
  return readBadge(await (await ask(`https://komarev.com/ghpvc/?username=${ME}`)).text());
}

export function readBadge(svg) {
  const n = [...svg.matchAll(/>\s*([\d,]+)\s*<\/text>/g)].at(-1)?.[1];
  if (!n) throw new Error('no number on the view badge');
  return Number(n.replaceAll(',', ''));
}

export async function mergedPulls() {
  const r = await github(`search/issues?per_page=1&q=${encodeURIComponent(MERGED)}`);
  if (!r.total_count || r.incomplete_results) throw new Error('the search gave only a part');
  return r.total_count;
}

/** When I last pushed to a public repo. */
export async function lastPush() {
  const push = (await github(`users/${ME}/events/public?per_page=100`)).find((e) => e.type === 'PushEvent');
  if (!push) throw new Error('no push in the public feed');
  return Date.parse(push.created_at);
}

/** My newest green square, like "2027-01-01 000024". Commits in private repos are in there too, as a number. */
export async function newestSquare() {
  const r = await github('graphql', { query: `{ user(login: "${ME}") { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }` });
  return findNewest(r.data.user.contributionsCollection.contributionCalendar.weeks);
}

export function findNewest(weeks) {
  const day = weeks.flatMap((w) => w.contributionDays).findLast((d) => d.contributionCount);
  if (!day) throw new Error('no green square at all');
  return `${day.date} ${String(day.contributionCount).padStart(6, '0')}`;
}
