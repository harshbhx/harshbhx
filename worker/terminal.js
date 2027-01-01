// The ball machine for people who live in a terminal: curl harshbhx.cv
// Everything is text. A ▀ shows two pixels: one in its own colour, and the one below it in the colour behind it.
import { dice } from './dice.js';

const ROWS = 12; // rows of pins, like in the README
const W = 72; // letters in a line, and the frame adds four
const MID = W / 2;
const TOP = 6; // first row of pins, in pixels
const DX = 4; // from box to box
const BOX = 30; // the boxes start here
const FLOOR = 40; // and end here
const ROOM = (FLOOR - BOX) * 3 - 3; // balls that fit in a box

// From the 256 colours that every terminal knows
const BLUE = 26, STEEL = 247, PIN = 195, WALL = 111, BALL = [252, 249], BLACK = 233, WHITE = 231, ORANGE = 209, GREEN = 41, DARK = 240, PEN = 69, SOFT = 245;
const ink = (f, b) => `\x1b[38;5;${f}${b === undefined ? '' : `;48;5;${b}`}m`;
const OFF = '\x1b[0m';
const link = (url, text) => `\x1b]8;;${url}\x1b\\${ink(ORANGE)}${text}${OFF}\x1b]8;;\x1b\\`; // most terminals let you click it

const way = (n) => { const roll = dice(n); return Array.from({ length: ROWS }, () => (roll() < 0.5 ? -1 : 1)); };
const left = (box) => MID + (box - ROWS / 2) * DX - 1; // the first of the three places in a box
const spot = (box, k) => [left(box) + [1, 0, 2][k % 3], FLOOR - 1 - Math.floor(k / 3)];

/** How many balls lie in each box, and where number n is going to lie. Same rules as in the README: the boxes get emptied after 180 balls, and a full box sends the ball to the next one. */
export function pile(n) {
  const full = Array(ROWS + 1).fill(0);
  for (let i = n - ((n - 1) % 180); ; i++) {
    let box = way(i).filter((d) => d > 0).length;
    const out = box < ROWS / 2 ? -1 : 1;
    while (full[box] >= ROOM && full[box + out] !== undefined) box += out;
    if (i === n) return { full, end: spot(box, full[box]) };
    full[box]++;
  }
}

/** Where the ball is, 30 times a second */
function* fall(n, [endX, endY]) {
  const roll = dice(`fall ${n}`);
  let [x, y] = [MID, -1];
  function* go(toX, toY, hop, frames) {
    for (let i = 1; i <= frames; i++) { const q = i / frames; yield [Math.round(x + (toX - x) * q), Math.round(y + (toY - y) * q * q - hop * 4 * q * (1 - q))]; }
    [x, y] = [toX, toY];
  }
  yield* go(MID, TOP - 1, 0, 8);
  let pin = MID;
  const turns = way(n);
  for (let i = 1; i < ROWS; i++) { pin += (turns[i - 1] * DX) / 2; yield* go(pin, TOP - 1 + i * 2, 1.1 + roll() * 0.8, 5); }
  yield* go(endX, endY, 1, 9);
  yield* go(endX, endY, 1, 4);
}

/** Everything that curl gets, piece by piece: [milliseconds to wait, text] */
export function* show({ views, up, ago }) {
  const { full, end } = pile(views);
  const px = Array.from({ length: FLOOR }, () => Array(W).fill(BLUE));
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < r + 3; i++) px[TOP + r * 2][MID + (i - (r + 2) / 2) * DX] = PIN;
  for (let b = 0; b <= ROWS + 1; b++) for (let y = BOX; y < FLOOR; y++) px[y][left(b) - 1] = WALL;
  for (const side of [-1, 1]) [5, 4, 3, 2].forEach((x, y) => { px[y][MID + side * x] = PIN; }); // the funnel
  full.forEach((n, box) => { for (let k = 0; k < n; k++) { const [x, y] = spot(box, k); px[y][x] = BALL[(x + y) % 2]; } });

  const words = Array.from({ length: FLOOR / 2 }, () => []); // letters on top of the pixels: [letter, its colour, the colour behind it]
  const write = (row, x, text, f = WHITE, b = BLUE) => [...text].forEach((t, i) => { words[row][x + i] = [t, f, b]; });
  const count = (n) => [...String(n).padStart(5, '0')].forEach((d, i) => write(1, 2 + i * 3, ` ${d} `, i === 4 ? BLACK : i < 5 - String(n).length ? DARK : WHITE, i === 4 ? ORANGE : BLACK));
  const two = (n) => String(Math.min(99, Math.floor(n))).padStart(2, '0');
  count(views - 1);
  write(2, 2, 'profile views');
  [...two(ago / 3_600_000)].forEach((d, i) => write(1, 50 + i * 3, ` ${d} `, WHITE, BLACK));
  [...two((ago % 3_600_000) / 60_000)].forEach((d, i) => write(1, 59 + i * 3, ` ${d} `, WHITE, BLACK));
  write(1, 57, 'h');
  write(1, 66, 'min');
  write(2, 50, 'since my last commit');

  const cell = (x, row) => words[row][x] ?? ['▀', px[row * 2][x], px[row * 2 + 1][x]];
  const edge = `${ink(BLACK, STEEL)}  `;
  const line = (row) => {
    let out = edge;
    let f, b;
    for (let x = 0; x < W; x++) {
      const [t, f2, b2] = cell(x, row);
      if (f2 !== f || b2 !== b) out += ink(f = f2, b = b2);
      out += t;
    }
    return `${out}${edge}${OFF}\n`;
  };
  const rows = FLOOR / 2;
  const lamps = Array.from({ length: W + 4 }, (_, i) => { const on = up[(i - 3 - left(0)) / DX]; return on === undefined ? ' ' : `${ink(on ? GREEN : DARK, STEEL)}●`; }).join('');
  const online = `${up.filter(Boolean).length} projects online right now`.padStart(51).padEnd(W + 4);
  yield [0, `\n${ink(STEEL)}${'▄'.repeat(W + 4)}${OFF}\n${Array.from({ length: rows }, (_, row) => line(row)).join('')}${ink(BLACK, STEEL)}${lamps}${OFF}\n${ink(BLACK, STEEL)}${online}${OFF}\n`];

  // From here on only what changes gets sent: up to the place, one letter, and back down. The cursor hides while it travels
  const again = (x, row) => { const [t, f, b] = cell(x, row); return `\x1b[${rows + 2 - row}A\x1b[${x + 3}G${ink(f, b)}${t}${OFF}\x1b[${rows + 2 - row}B\r`; };
  const frame = (places) => `\x1b[?25l${places.map(([x, row]) => again(x, row)).join('')}\x1b[?25h`;
  let old;
  let wait = 300; // a moment to look at it first
  for (const [x, y] of fall(views, end)) {
    const places = [];
    if (old) { px[old[1]][old[0]] = old[2]; places.push([old[0], old[1] >> 1]); }
    old = y < 0 ? undefined : [x, y, px[y][x]];
    if (old) { px[y][x] = ORANGE; places.push([x, y >> 1]); }
    yield [wait, frame(places)];
    wait = 33;
  }
  count(views);
  yield [120, frame(Array.from({ length: 15 }, (_, i) => [2 + i, 1]))];

  for (const text of [
    '',
    `  \x1b[1m${ink(PEN)}hi, i'm harsh${OFF}  ${ink(SOFT)}and the orange ball was you${OFF}`,
    '',
    '  I build AI agents and voice apps, and I test them until something breaks.',
    '  In the last three months of 2026, 67 of my pull requests got merged into',
    "  other people's projects, like code-server and typescript-eslint.",
    '',
    `  ${link('https://github.com/harshbhx', 'github.com/harshbhx')}   ${link('mailto:harshbhx@gmail.com', 'harshbhx@gmail.com')}   ${link('https://www.linkedin.com/in/harshbhx', 'linkedin.com/in/harshbhx')}`,
    '',
  ]) yield [text ? 110 : 40, `${text}\n`];
}
