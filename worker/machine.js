// The ball machine: one ball for every visit, a counter, the time since my last commit and a lamp for every project.
import { dice, r1 } from './dice.js';

const ROWS = 12; // 12 rows of pins make 13 boxes, and I have 13 projects
export const TRAY = 180; // then the boxes get emptied
const LOOP = 20; // seconds until your ball falls again, for people who scroll down later
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// In pixels. mid: where the balls drop in. dx, dy: from pin to pin. y0: first row. top, floor: the boxes. tip: end of the funnel. gate: top of the blue
const LAYOUT = {
  wide: { mid: 423, dx: 46, dy: 16.6, y0: 125, top: 314, floor: 394.6, tip: 104, gate: 65, pin: 3.1, ball: 4.3, wall: 2.8 },
  phone: { mid: 179, dx: 24.4, dy: 16.8, y0: 143, top: 334, floor: 421.6, tip: 110, gate: 55, pin: 2.2, ball: 3.15, wall: 2.2 },
};

/** Left or right at every pin, as -1 and 1. Ball number n always falls the same way, so the count is all there is to remember. */
function way(n) {
  const roll = dice(n);
  return Array.from({ length: ROWS }, () => (roll() < 0.5 ? -1 : 1));
}

/** Where ball number k of a box comes to rest. They lie like oranges in a crate: every second layer sits in the gaps. */
function rest(L, box, k) {
  const r = L.ball;
  const room = L.dx - L.wall;
  const even = Math.floor(room / (2 * r));
  const odd = Math.floor((room - r) / (2 * r));
  const upper = k % (even + odd) >= even;
  const layer = 2 * Math.floor(k / (even + odd)) + (upper ? 1 : 0);
  const i = (k % (even + odd)) - (upper ? even : 0);
  const side = (i % 2 ? -1 : 1) * Math.ceil(i / 2) + ((upper ? odd : even) % 2 ? 0 : 0.5); // from the middle to the sides
  const shift = even === odd ? (upper ? r / 2 : -r / 2) : 0;
  return { x: L.mid + (box - ROWS / 2) * L.dx + side * 2 * r + shift, y: L.floor - r - layer * r * Math.sqrt(3) };
}

/** All balls since the boxes got emptied. The last one is this visit. */
export function pile(layout, n) {
  const L = LAYOUT[layout];
  const full = Array(ROWS + 1).fill(0);
  const fits = (box) => rest(L, box, full[box]).y > L.top + L.ball;
  const balls = [];
  for (let i = n - ((n - 1) % TRAY); i <= n; i++) {
    let box = way(i).filter((d) => d > 0).length;
    const out = box < ROWS / 2 ? -1 : 1;
    while (!fits(box) && full[box + out] !== undefined) box += out; // no room left, so it rolls into the next box
    balls.push({ box, ...rest(L, box, full[box]++) });
  }
  return balls;
}

/** The fall of ball n as key frames: through the funnel, from pin to pin, into its box and one small bounce */
function fall(L, n, end) {
  const roll = dice(`fall ${n}`);
  const frames = [];
  let [x, y, t] = [L.mid, L.gate - 12, 0.25];
  const go = (toX, toY, hop, seconds) => { // a throw: up by hop, then down to the next place
    const s = (Math.sqrt(2 * hop) + Math.sqrt(2 * (hop + toY - y))) / seconds;
    const steps = Math.max(3, Math.round(seconds / 0.035));
    for (let i = 1; i <= steps; i++) {
      const q = (seconds * i) / steps;
      frames.push([t + q, x + ((toX - x) * i) / steps, y - s * Math.sqrt(2 * hop) * q + (s * s * q * q) / 2]);
    }
    [x, y, t] = [toX, toY, t + seconds];
  };
  frames.push([0, x, y], [t, x, y]);
  go(L.mid, L.tip - 4, 0, 0.28);
  const touch = L.y0 - L.pin - L.ball + 1;
  let pin = L.mid;
  go(pin + (roll() - 0.5) * 2, touch, 0, 0.13);
  way(n).forEach((d, i) => {
    pin += (d * L.dx) / 2;
    if (i < ROWS - 1) go(pin + (roll() - 0.5) * 2.4, touch + (i + 1) * L.dy, 2 + roll() * 3.5, 0.145 + roll() * 0.02);
  });
  go(end.x, end.y, 3, 0.32);
  go(end.x, end.y, 3, 0.13);
  const at = (px, py) => `transform:translate(${r1(px)}px,${r1(py)}px)`;
  const key = ([s, px, py]) => `${Number(((s * 100) / LOOP).toFixed(2))}%{${at(px, py)}}`;
  return `@keyframes fall{${frames.map(key).join('')}98%{${at(end.x, end.y)};opacity:1}99%{${at(end.x, end.y)};opacity:0}99.1%{${at(L.mid, L.gate - 12)};opacity:0}to{${at(L.mid, L.gate - 12)};opacity:1}}`;
}

const digits = (n, wheels) => [...String(Math.min(Math.floor(n), 10 ** wheels - 1)).padStart(wheels, '0')].map(Number);

/**
 * svg, layout  machine-wide.svg and wide, or machine-phone.svg and phone
 * views        which visit this is
 * up           which projects are online, true or false for every lamp
 * ago          milliseconds since my last commit
 */
export function machine(svg, layout, { views, up, ago }) {
  const L = LAYOUT[layout];
  const photo = svg.indexOf('<image '); // most of the file is the photo of the empty machine. Nothing changes in there, so keep it out of the way
  const after = svg.indexOf('/>', photo) + 2;
  const balls = pile(layout, views);
  const mine = balls.pop();

  const wheels = {};
  const [was, is] = [digits(views - 1, 5), digits(views, 5)];
  is.forEach((d, i) => { // the counter rolls on when your ball lands. Zeros in front are darker
    wheels[`views-${i}`] = `class="w${d !== was[i] ? ' roll' : ''}${views < 10 ** (4 - i) ? ' zero' : ''}" style="--a:${was[i]};--b:${d < was[i] ? 10 : d}"`;
  });
  const days = ago >= 100 * HOUR; // the window has two wheels, so after that it says days and hours
  const time = [...digits(days ? ago / DAY : ago / HOUR, 2), ...digits(days ? (ago % DAY) / HOUR : (ago % HOUR) / 60_000, 2)];
  ['h-0', 'h-1', 'min-0', 'min-1'].forEach((id, i) => { wheels[id] = `class="w" style="--b:${time[i]}"`; });

  const out = svg.slice(after)
    .replace(/id="((?:views|h|min)-\d)" class="w[^"]*" style="[^"]*"/g, (_, id) => `id="${id}" ${wheels[id]}`)
    .replace(/id="lamp-(\d+)" class="[^"]*"/g, (_, i) => `id="lamp-${i}" class="lamp${up[i] ? '' : ' off'}"`)
    .replace('<g id="pile"></g>', () => `<g>${balls.map((b) => `<use href="#b" x="${r1(b.x)}" y="${r1(b.y)}"/>`).join('')}</g>`)
    .replace('<g id="you"></g>', () => `<g id="you" transform="translate(${r1(mine.x)} ${r1(mine.y)})"><use href="#o"/></g>`);
  const online = [...String(up.filter(Boolean).length)].reverse();
  let head = svg.slice(0, photo)
    .replace('<style id="fall"></style>', () => `<style>${fall(L, views, mine)}</style>`)
    .replace(/(<g id="count" data-at="([^"]*)">)<\/g>/, (_, open, place) => { // how many are online, written from right to left
      const [right, y, step] = place.split(' ').map(Number);
      return `${open}${online.map((d, i) => `<use href="#c${d}" x="${r1(right - step * (i + 0.5))}" y="${y}"/>`).join('')}</g>`;
    });
  if (days) head = head.replace('id="hours-min"', '$& display="none"').replace('id="days-hours" display="none"', 'id="days-hours"');
  return head + svg.slice(photo, after) + out;
}
