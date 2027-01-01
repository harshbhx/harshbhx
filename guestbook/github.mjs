// What only GitHub can tell me, and only with the key that it gives its own jobs.
const ME = 'harshbhx';
const HERE = process.env.GITHUB_REPOSITORY ?? `${ME}/${ME}`;
export const TITLE = 'Carve my name'; // the issue that somebody sends to get on the bench

export async function github(path, { method = 'GET', body } = {}) {
  const token = process.env.GITHUB_TOKEN;
  const r = await fetch(`https://api.github.com/${path}`, {
    method,
    headers: { 'user-agent': `${ME}-guestbook`, ...(token && { authorization: `Bearer ${token}` }) },
    ...(body && { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`GitHub said ${r.status} to ${method} ${path.split('?')[0]}`);
  return r.json();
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

/** My newest commit in a public repo, on any branch */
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
