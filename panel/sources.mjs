// Where the numbers and the names come from.
const ME = 'harshbhx';
const HERE = process.env.GITHUB_REPOSITORY ?? `${ME}/${ME}`;
const MERGED = `author:${ME} type:pr is:merged -user:${ME} -user:dualmindlabs -user:DhairyaPatel-Devloper`; // other people's projects only
export const TITLE = 'Carve my name'; // the issue that somebody sends to get on the bench

// What my READMEs say about their tests. "More than 4,500" counts as 4,500
const TESTS = {
  'gavel-auction': /More than ([\d,]+) test cases/,
  probate: /More than ([\d,]+) automated tests/,
  'tarang-fm': /([\d,]+)\+ tests/,
  'isle-of-maybe': /([\d,]+) tests all passing/,
  modscrim: /\*\*([\d,]+) tests\*\*/,
  halo: /tests: (\d+) unit \+ (\d+) e2e/,
};

async function ask(url, options = {}) {
  const r = await fetch(url, { ...options, headers: { 'user-agent': `${ME}-panel`, ...options.headers }, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} said ${r.status}`);
  return r;
}

export async function github(path, { method = 'GET', body, token = process.env.GITHUB_TOKEN } = {}) {
  const r = await ask(`https://api.github.com/${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {}, ...(body && { body: JSON.stringify(body) }) });
  return r.json();
}

/** Views since January 2027. An invisible picture at the end of my README counts them, and only GitHub's own picture loader adds to it. */
export async function newViews() {
  return readBadge(await (await ask(`https://komarev.com/ghpvc/?username=${ME}`)).text());
}

export function readBadge(svg) {
  const n = [...svg.matchAll(/>\s*([\d,]+)\s*<\/text>/g)].at(-1)?.[1];
  if (!n) throw new Error('no number on the view badge');
  return Number(n.replaceAll(',', ''));
}

/** { project: tests }, only for the READMEs that answered */
export async function tests() {
  const found = await Promise.allSettled(Object.keys(TESTS).map(async (repo) => [repo, readTests(repo, await (await ask(`https://raw.githubusercontent.com/${ME}/${repo}/HEAD/README.md`)).text())]));
  return Object.fromEntries(found.filter((f) => f.value).map((f) => f.value));
}

export function readTests(repo, readme) {
  const m = readme.match(TESTS[repo]);
  if (!m) throw new Error(`${repo} doesn't say how many tests it has`);
  return m.slice(1).reduce((sum, n) => sum + Number(n.replaceAll(',', '')), 0);
}

/** The newest pull request of mine that somebody merged: { repo, at }. Without the token, because GitHub lets a job search in its own repo only. */
export async function lastMerge() {
  return newestMerge((await github(`search/issues?per_page=50&sort=updated&order=desc&q=${encodeURIComponent(MERGED)}`, { token: null })).items);
}

export function newestMerge(items) {
  const all = items.map((i) => ({ repo: i.repository_url.split('/').at(-1), at: Date.parse(i.pull_request.merged_at) })).filter((m) => m.at);
  if (!all.length) throw new Error('no merged pull request');
  return all.reduce((a, b) => (b.at > a.at ? b : a));
}

/** My newest commit in a public repo, on any branch. (GitHub's public feed would be simpler, but it skips a lot of pushes.) */
export async function lastCommit() {
  const r = await github('graphql', { method: 'POST', body: { query: `{ user(login: "${ME}") {
    repositories(first: 15, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: { field: PUSHED_AT, direction: DESC }) { nodes {
      refs(refPrefix: "refs/heads/", first: 10, orderBy: { field: TAG_COMMIT_DATE, direction: DESC }) { nodes { target { ... on Commit { committedDate author { user { login } } } } } }
    } }
  } }` } });
  return findLast(r.data.user.repositories.nodes);
}

export function findLast(repos) {
  const mine = repos.flatMap((repo) => repo.refs.nodes).map((branch) => branch.target).filter((commit) => commit.author?.user?.login === ME);
  if (!mine.length) throw new Error('no commit of mine in a public repo');
  return Math.max(...mine.map((commit) => Date.parse(commit.committedDate)));
}

/** My newest green square, like "2027-01-01 000024". Commits in private repos are in there too, as a number. */
export async function newestSquare() {
  const r = await github('graphql', { method: 'POST', body: { query: `{ user(login: "${ME}") { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }` } });
  return findNewest(r.data.user.contributionsCollection.contributionCalendar.weeks);
}

export function findNewest(weeks) {
  const day = weeks.flatMap((w) => w.contributionDays).findLast((d) => d.contributionCount);
  if (!day) throw new Error('no green square at all');
  return `${day.date} ${String(day.contributionCount).padStart(6, '0')}`;
}

/** Everybody who ever sent the issue, oldest first. The issues are the guest book, so nothing can get lost. */
export async function guests() {
  const all = [];
  for (let page = 1; ; page++) {
    const some = await github(`repos/${HERE}/issues?state=all&sort=created&direction=asc&per_page=100&page=${page}`);
    all.push(...some);
    if (some.length < 100) return readGuests(all);
  }
}

export const readGuests = (issues) => issues
  .filter((i) => !i.pull_request && i.user?.type === 'User' && i.title.trim().toLowerCase().startsWith(TITLE.toLowerCase()))
  .map((i) => ({ name: i.user.login, number: i.number, open: i.state === 'open' }));
