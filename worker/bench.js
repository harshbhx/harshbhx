// Carves names into the school bench. bench-wide.svg and bench-phone.svg are normal pictures with an empty place for them.
import { dice, r1 } from './dice.js';

export const ROOM = 25; // names that fit on the bench
const FRESH = 3; // the newest cuts are still light, like new wood. Older ones have turned dark
const SIZES = [[142, 15.8], [122, 14.2], [104, 12.9]]; // how wide and how high a place is

// The places for the names: middle x and y, angle, and which size
const PLACES = {
  wide: [[669, 241, 1.1, 0], [402, 216, -2.3, 1], [452, 290, -3.1, 1], [431, 163, -1.3, 2], [249, 214, -1.8, 0], [190, 265, 1.0, 2], [665, 289, -0.8, 2], [74, 291, 1.0, 2], [384, 188, -0.1, 0], [546, 166, 0.5, 2], [531, 190, 1.4, 1], [343, 242, 1.3, 2], [681, 267, -0.6, 0], [85, 191, -0.1, 2], [536, 216, 2.0, 2], [199, 290, -0.0, 1], [93, 240, 0.1, 0], [325, 291, 2.3, 2], [316, 163, 1.9, 2], [73, 263, -0.7, 2], [224, 190, -0.8, 0], [461, 239, -1.4, 2], [449, 267, 1.5, 1], [90, 216, 0.0, 1], [314, 265, 0.4, 1]],
  phone: [[220, 233, -0.6, 0], [66, 312, -3.1, 2], [75, 487, 1.4, 2], [179, 308, 0.1, 2], [266, 361, -2.2, 0], [68, 460, -1.7, 2], [77, 234, -0.8, 2], [89, 383, -1.8, 2], [99, 257, -3.1, 0], [194, 460, -2.6, 2], [205, 409, -1.0, 2], [235, 261, -1.7, 2], [211, 285, 1.7, 1], [179, 335, 2.0, 2], [79, 284, -3.2, 2], [292, 309, 0.5, 2], [78, 435, -0.1, 2], [203, 434, -0.9, 2], [90, 207, -0.4, 2], [110, 362, -0.7, 2], [292, 333, 1.0, 2], [78, 411, -1.5, 1], [206, 483, -0.8, 2], [252, 385, -2.5, 1], [66, 333, 1.3, 2]],
};

/** One name with its middle at x, y. A long one gets narrow first and then smaller, until it fits. */
function cut(letters, name, [x, y, angle, size], used) {
  const roll = dice(name);
  const [room, cap] = SIZES[size];
  let end = -45;
  const all = [...name].filter((c) => letters[c]).map((c) => {
    const { w, d } = letters[c];
    const id = `${c.charCodeAt(0)}-${Math.floor(roll() * d.length)}`;
    used.add(id);
    const at = end + 45;
    end = at + w * 10;
    return `<use href="#k${id}" transform="translate(${r1(at)} ${r1((roll() - 0.5) * 16)}) rotate(${r1((roll() - 0.5) * 7)})"/>`;
  });
  const wide = Math.min(cap / 210, room / end); // a capital letter is 210 high
  const high = Math.min(cap / 210, wide * 1.4);
  const a = (angle * Math.PI) / 180;
  const [dx, dy] = [(-end / 2) * wide, high * 84];
  return `<g transform="translate(${r1(x + dx * Math.cos(a) - dy * Math.sin(a))} ${r1(y + dx * Math.sin(a) + dy * Math.cos(a))}) rotate(${angle}) scale(${wide.toFixed(4)} ${high.toFixed(4)})">${all.join('')}</g>`;
}

/** names: everybody, in the order they came. letters: letters.json, the alphabet cut with a knife */
export function bench(svg, layout, names, letters) {
  const used = new Set();
  const last = names.map((name, i) => [name, PLACES[layout][i % ROOM]]).slice(-ROOM); // a name keeps its place until somebody goes over it
  const group = (list) => list.map(([name, place]) => cut(letters, name, place, used)).join('');
  const old = group(last.slice(0, -FRESH));
  const fresh = group(last.slice(-FRESH));
  const shapes = [...used].map((id) => { const [c, v] = id.split('-'); return `<path id="k${id}" d="${letters[String.fromCharCode(c)].d[v]}"/>`; }).join('');
  const layers = (id, list) => list.map(([x, y, fill, opacity]) => `<use href="#${id}" x="${x}" y="${y}" fill="${fill}" opacity="${opacity}"/>`).join('');
  return svg.replace('<g id="names"></g>', () => `<defs>${shapes}<g id="old">${old}</g><g id="fresh">${fresh}</g></defs>${layers('old', [[0.8, 0.9, '#efc795', 0.5], [0, 0, '#2a1106', 0.86]])}${layers('fresh', [[-0.8, -0.9, '#2a1106', 0.8], [0.7, 0.8, '#6b3413', 0.6], [0, 0, '#fbe3bb', 1]])}`);
}
