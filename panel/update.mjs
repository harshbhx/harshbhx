// GitHub runs this by itself, see .github/workflows/panel.yml
// node panel/update.mjs <folder> <thanks.json>   checks everything, draws the pictures into the folder and notes who to thank
import { readFile, writeFile } from 'node:fs/promises';
import { carve, seat } from './bench.mjs';
import { draw } from './draw.mjs';
import { PROJECTS, whoIsUp } from './projects.mjs';
import { guests, lastCommit, lastMerge, newViews, newestSquare, tests } from './sources.mjs';

const CARRIED_OVER = 7279; // views from the counters I used before this one

/** What we know now, from the last check and this one. A source that gives no answer keeps its last number. */
export function sumUp(old, found, checked) {
  const n = { checked, views: old.views, up: old.up, tests: { ...old.tests, ...found.tests }, merge: old.merge, last: old.last, square: old.square, names: found.names ?? old.names ?? [] };
  if (found.views !== undefined) n.views = Math.max(old.views ?? 0, CARRIED_OVER + found.views);
  if (found.up?.some(Boolean)) n.up = found.up; // all dark at once means the trouble is on this side
  if (found.merge && found.merge.at > (old.merge?.at ?? 0)) n.merge = found.merge;
  if (found.commit) n.last = Math.max(old.last ?? 0, Math.min(found.commit, checked));
  if (found.square) {
    // For private repos I only see that my green square got darker since the last check. So I did commit, somewhere in between
    const darker = old.square && found.square > old.square;
    if (darker && !(found.commit > old.checked)) n.last = Math.max(n.last ?? 0, Math.round((old.checked + checked) / 2));
    n.square = found.square;
  }
  for (const k of ['views', 'up', 'merge', 'last']) if (!n[k]) throw new Error(`no number for ${k}, and none from before`);
  return n;
}

if (process.argv[1]?.endsWith('update.mjs')) {
  const [folder, thanks] = process.argv.slice(2);
  const old = JSON.parse(await readFile(`${folder}/numbers.json`, 'utf8').catch(() => '') || '{}');
  const found = {};
  const sources = { views: newViews, up: whoIsUp, tests, merge: lastMerge, commit: lastCommit, square: newestSquare, guests };
  await Promise.all(Object.entries(sources).map(async ([name, get]) => {
    try { found[name] = await get(); } catch (why) { console.log(`::warning::${name}: ${why.message}`); }
  }));
  const bench = found.guests && seat(found.guests);
  const n = sumUp(old, { ...found, names: bench?.names }, Date.now());
  const picture = (f) => readFile(new URL(f, import.meta.url), 'utf8');
  for (const size of ['wide', 'phone']) {
    await writeFile(`${folder}/${size}.svg`, draw(await picture(`${size}.svg`), n));
    await writeFile(`${folder}/bench-${size}.svg`, carve(await picture(`bench-${size}.svg`), size, n.names));
  }
  await writeFile(`${folder}/numbers.json`, `${JSON.stringify(n, null, 2)}\n`);
  if (thanks) await writeFile(thanks, JSON.stringify((found.guests ?? []).filter((g) => g.open).map((g) => ({ number: g.number, already: bench.already.has(g.number) }))));
  console.log(`${n.views} views, ${n.up.filter(Boolean).length} of ${n.up.length} projects online, ${Object.values(n.tests).reduce((a, b) => a + b, 0)} tests, last merged in ${n.merge.repo}, last commit ${new Date(n.last).toISOString()}, ${n.names.length} names`);
  PROJECTS.forEach((url, i) => { if (!n.up[i]) console.log(`::warning::${url} is down`); });
}
