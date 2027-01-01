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

/** My newest commit in a public repo, on any branch. (GitHub's public feed would be simpler, but it skips a lot of pushes.) */
export async function lastCommit() {
  const r = await github('graphql', { query: `{ user(login: "${ME}") {
    repositories(first: 15, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: { field: PUSHED_AT, direction: DESC }) { nodes {
      refs(refPrefix: "refs/heads/", first: 10, orderBy: { field: TAG_COMMIT_DATE, direction: DESC }) { nodes { target { ... on Commit { committedDate author { user { login } } } } } }
    } }
  } }` });
  return findLast(r.data.user.repositories.nodes);
}

export function findLast(repos) {
  const mine = repos.flatMap((repo) => repo.refs.nodes).map((branch) => branch.target).filter((commit) => commit.author?.user?.login === ME);
  if (!mine.length) throw new Error('no commit of mine in a public repo');
  return Math.max(...mine.map((commit) => Date.parse(commit.committedDate)));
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
