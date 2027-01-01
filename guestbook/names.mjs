// Runs on GitHub when somebody carves their name. Writes numbers.json for the Worker, and a list of who to thank.
// node guestbook/names.mjs <folder> <thanks.json>
import { writeFile } from 'node:fs/promises';
import { ROOM } from '../worker/bench.js';
import { merge } from '../worker/facts.js';
import { guests, lastCommit } from './github.mjs';

const HIDDEN = []; // names I don't want on my bench

/** Who is on the bench, in the order they came. When it's full, a new name goes over the oldest one, and that person can carve again. */
export function seat(all) {
  const names = [];
  const already = new Set(); // issues from people who are still on the bench
  for (const { name, number } of all) {
    if (HIDDEN.includes(name)) continue;
    if (names.slice(-ROOM).includes(name)) already.add(number);
    else names.push(name);
  }
  return { names, already };
}

if (process.argv[1]?.endsWith('names.mjs')) {
  const [folder, thanks] = process.argv.slice(2);
  const all = await guests();
  const { names, already } = seat(all);
  const extra = async (name, get) => { try { return { [name]: await get() }; } catch (why) { console.log(`::warning::${name}: ${why.message}`); return {}; } };
  const numbers = { names, ...(await extra('last', lastCommit)), ...(await extra('merge', merge)) };
  await writeFile(`${folder}/numbers.json`, `${JSON.stringify(numbers, null, 2)}\n`);
  await writeFile(thanks, JSON.stringify(all.filter((g) => g.open).map((g) => ({ number: g.number, already: already.has(g.number) }))));
  console.log(`${names.length} names, last commit ${new Date(numbers.last).toISOString()}, last merged in ${numbers.merge?.repo}`);
}
