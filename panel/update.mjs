// GitHub runs this by itself, see .github/workflows/panel.yml
// node panel/update.mjs <folder>   checks all the numbers and draws both pictures into the folder
import { readFile, writeFile } from 'node:fs/promises';
import { draw } from './draw.mjs';
import { PROJECTS, whoIsUp } from './projects.mjs';
import { lastCommit, mergedPulls, newViews, newestSquare } from './sources.mjs';

const CARRIED_OVER = 7279; // views from the counters I used before this one

/** What we know now, from the last check and this one. A source that gives no answer keeps its last number. */
export function sumUp(old, { views, up, merged, commit, square }, checked) {
  const n = { ...old, checked };
  if (views !== undefined) n.views = Math.max(old.views ?? 0, CARRIED_OVER + views);
  if (merged) n.merged = merged;
  if (up?.some(Boolean)) n.up = up; // all dark at once means the trouble is on this side
  if (commit) n.last = Math.max(old.last ?? 0, Math.min(commit, checked));
  if (square) {
    // For private repos I only see that my green square got darker since the last check. So I did commit, somewhere in between
    const darker = old.square && square > old.square;
    if (darker && !(commit > old.checked)) n.last = Math.max(n.last ?? 0, Math.round((old.checked + checked) / 2));
    n.square = square;
  }
  for (const k of ['views', 'up', 'merged', 'last']) if (n[k] === undefined) throw new Error(`no number for ${k}, and none from before`);
  return n;
}

if (import.meta.main ?? process.argv[1].endsWith('update.mjs')) {
  const folder = process.argv[2];
  const old = JSON.parse(await readFile(`${folder}/numbers.json`, 'utf8').catch(() => '{}'));
  const found = {};
  await Promise.all(Object.entries({ views: newViews, up: whoIsUp, merged: mergedPulls, commit: lastCommit, square: newestSquare }).map(async ([name, get]) => {
    try { found[name] = await get(); } catch (why) { console.log(`::warning::${name}: ${why.message}`); }
  }));
  const n = sumUp(old, found, Date.now());
  for (const f of ['wide.svg', 'phone.svg']) await writeFile(`${folder}/${f}`, draw(await readFile(new URL(f, import.meta.url), 'utf8'), n));
  await writeFile(`${folder}/numbers.json`, `${JSON.stringify(n, null, 2)}\n`);
  console.log(`${n.views} views, ${n.up.filter(Boolean).length} of ${n.up.length} projects online, ${n.merged} merged, last commit ${new Date(n.last).toISOString()}`);
  PROJECTS.forEach((url, i) => { if (!n.up[i]) console.log(`::warning::${url} is down`); });
}
