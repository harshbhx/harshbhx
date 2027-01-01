// Carves names into the school bench. bench-wide.svg and bench-phone.svg are normal pictures with an empty place for them.
import { readFileSync } from 'node:fs';

const { letters, places } = JSON.parse(readFileSync(new URL('letters.json', import.meta.url), 'utf8'));
const ROOM = Math.min(...Object.values(places).map((p) => p.length)); // names that fit on both pictures
const FRESH = 3; // the newest cuts are still light, like new wood. Older ones have turned dark
const HIDDEN = []; // names I don't want on my bench
const r1 = (n) => Number(n.toFixed(1));

/** Who is on the bench, in the order they came. When it's full, a new name goes over the oldest one, and that person can carve again. */
export function seat(guests) {
  const names = [];
  const already = new Set(); // issues from people who are still on the bench
  for (const { name, number } of guests) {
    if (HIDDEN.includes(name)) continue;
    if (names.slice(-ROOM).includes(name)) already.add(number);
    else names.push(name);
  }
  return { names, already };
}

/** A dice that always rolls the same for the same name, so a name never changes its look */
function dice(name) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** One name with its middle at x, y. A long one gets narrow first and then smaller, until it fits into `room`. */
function cut(name, [x, y, angle, room, size], used) {
  const roll = dice(name);
  let end = -45;
  const all = [...name].filter((c) => letters[c]).map((c) => {
    const { w, d } = letters[c];
    const id = `${c.charCodeAt(0)}-${Math.floor(roll() * d.length)}`;
    used.add(id);
    const at = end + 45;
    end = at + w * 10;
    return `<use href="#k${id}" transform="translate(${r1(at)} ${r1((roll() - 0.5) * 16)}) rotate(${r1((roll() - 0.5) * 7)})"/>`;
  });
  const wide = Math.min(size / 210, room / end); // a capital letter is 210 high
  const high = Math.min(size / 210, wide * 1.4);
  const a = (angle * Math.PI) / 180;
  const [dx, dy] = [(-end / 2) * wide, high * 210 * 0.4];
  return `<g transform="translate(${r1(x + dx * Math.cos(a) - dy * Math.sin(a))} ${r1(y + dx * Math.sin(a) + dy * Math.cos(a))}) rotate(${angle}) scale(${wide.toFixed(4)} ${high.toFixed(4)})">${all.join('')}</g>`;
}

export function carve(svg, layout, names) {
  const spots = places[layout].slice(0, ROOM);
  const used = new Set();
  const last = names.map((name, i) => [name, spots[i % ROOM]]).slice(-ROOM); // a name keeps its spot until somebody goes over it
  const group = (list) => list.map(([name, spot]) => cut(name, spot, used)).join('');
  const old = group(last.slice(0, -FRESH));
  const fresh = group(last.slice(-FRESH));
  const shapes = [...used].map((id) => { const [c, v] = id.split('-'); return `<path id="k${id}" d="${letters[String.fromCharCode(c)].d[v]}"/>`; }).join('');
  const layers = (id, list) => list.map(([x, y, fill, opacity]) => `<use href="#${id}" x="${x}" y="${y}" fill="${fill}" opacity="${opacity}"/>`).join('');
  return svg.replace(/<g id="names">.*?<\/g><!--\/names-->/s, `<g id="names"><defs>${shapes}<g id="old">${old}</g><g id="fresh">${fresh}</g></defs>${layers('old', [[0.8, 0.9, '#efc795', 0.5], [0, 0, '#2a1106', 0.86]])}${layers('fresh', [[-0.8, -0.9, '#2a1106', 0.8], [0.7, 0.8, '#6b3413', 0.6], [0, 0, '#fbe3bb', 1]])}</g><!--/names-->`);
}
