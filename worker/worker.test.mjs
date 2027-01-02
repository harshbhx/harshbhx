import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bench, ROOM } from './bench.js';
import { counter, stops } from './counter.js';
import { newestMerge, newestSquare, PROJECTS, sumUp } from './facts.js';
import { label, says } from './label.js';
import { machine, pile, TRAY } from './machine.js';
import { plate } from './plate.js';
import { pile as terminalPile, show } from './terminal.js';

const picture = (name) => readFileSync(new URL(`pictures/${name}.svg`, import.meta.url), 'utf8');
const letters = JSON.parse(readFileSync(new URL('pictures/letters.json', import.meta.url), 'utf8'));
const machines = { wide: picture('machine-wide'), phone: picture('machine-phone') };
const HOUR = 3_600_000;
const all = PROJECTS.map(() => true);
const draw = (layout, more) => machine(machines[layout], layout, { views: 7291, up: all, ago: 2 * HOUR + 14.5 * 60_000, ...more });
const shows = (svg, name) => [...svg.matchAll(new RegExp(`id="${name}-\\d" class="w[^"]*" style="(?:--a:\\d+;)?--b:(\\d+)"`, 'g'))].map((m) => m[1] % 10).join('');

test('the windows show the visit and the time since my last commit', () => {
  for (const layout of ['wide', 'phone']) {
    const svg = draw(layout);
    assert.deepEqual(['views', 'h', 'min'].map((name) => shows(svg, name)), ['07291', '02', '14']);
  }
});

test('after a hundred hours it says days and hours', () => {
  const svg = draw('wide', { ago: 123 * HOUR });
  assert.deepEqual([shows(svg, 'h'), shows(svg, 'min')], ['05', '03']);
  assert.match(svg, /id="hours-min" display="none"/);
  assert.match(svg, /id="days-hours">/);
});

test('only the wheels that change roll on, also from 7299 to 7300', () => {
  const rolls = (views) => [...draw('wide', { views }).matchAll(/id="views-(\d)" class="w roll[^"]*" style="--a:(\d);--b:(\d+)"/g)].map((m) => m.slice(1).join(' '));
  assert.deepEqual(rolls(7291), ['4 0 1']);
  assert.deepEqual(rolls(7300), ['2 2 3', '3 9 10', '4 9 10']);
});

test('one lamp for every project, and the number next to them is right', () => {
  const svg = draw('phone', { up: all.map((_, i) => i !== 4) });
  assert.equal(svg.match(/class="lamp"/g).length, 12);
  assert.equal(svg.match(/class="lamp off"/g).length, 1);
  assert.equal([...svg.matchAll(/href="#c(\d)"/g)].map((m) => m[1]).reverse().join(''), '12');
});

test('every visit adds one ball, the others stay where they are', () => {
  for (const layout of ['wide', 'phone']) {
    const [before, after] = [pile(layout, 7291), pile(layout, 7292)];
    assert.equal(after.length, before.length + 1);
    assert.deepEqual(after.slice(0, -1), before);
  }
});

test('the boxes get emptied in time, and no ball lies on another one or outside', () => {
  for (const layout of ['wide', 'phone']) {
    assert.equal(pile(layout, TRAY * 41).length, TRAY);
    assert.equal(pile(layout, TRAY * 41 + 1).length, 1);
    const r = layout === 'wide' ? 4.3 : 3.15;
    for (let tray = 40; tray < 60; tray++) {
      const balls = pile(layout, TRAY * tray);
      for (const [i, a] of balls.entries()) {
        assert.ok(a.y > (layout === 'wide' ? 314 : 334), `too high: ${a.y}`);
        for (const b of balls.slice(0, i)) if (a.box === b.box) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 2 * r - 0.01);
      }
    }
  }
});

test('the balls make a hill: most of them land in the middle', () => {
  const boxes = Array(13).fill(0);
  for (let tray = 1; tray <= 50; tray++) for (const b of pile('wide', TRAY * tray)) boxes[b.box]++;
  assert.ok(boxes[6] > boxes[4] && boxes[4] > boxes[2] && boxes[2] > boxes[0], boxes.join(' '));
  assert.ok(boxes[6] > boxes[8] && boxes[8] > boxes[10] && boxes[10] > boxes[12], boxes.join(' '));
});

test('your ball ends where it lies', () => {
  const svg = draw('wide');
  const { x, y } = pile('wide', 7291).at(-1);
  assert.ok(svg.includes(`98%{transform:translate(${Number(x.toFixed(1))}px,${Number(y.toFixed(1))}px);opacity:1}`));
});

const cuts = (svg) => (svg.match(/<g transform="translate\([^>]*scale\([^>]*>/g) ?? []).length;
const where = (svg, name) => svg.split('<g transform=').find((g) => [...g.matchAll(/#k(\d+)-/g)].map((m) => String.fromCharCode(m[1])).join('') === name)?.match(/^"[^"]*"/)[0];

test('names keep their place on the bench, and the bench is never fuller than it can be', () => {
  for (const layout of ['wide', 'phone']) {
    const svg = picture(`bench-${layout}`);
    const mine = cuts(bench(svg, layout, [], letters));
    const crowd = Array.from({ length: 300 }, (_, i) => `guest-${i}`);
    assert.equal(cuts(bench(svg, layout, crowd, letters)) - mine, ROOM);
    assert.ok(where(bench(svg, layout, crowd.slice(0, 12), letters), 'guest-3'));
    assert.equal(where(bench(svg, layout, crowd.slice(0, 20), letters), 'guest-3'), where(bench(svg, layout, crowd.slice(0, 12), letters), 'guest-3'));
  }
});

test('a strange name can not break the picture', () => {
  assert.doesNotMatch(bench(picture('bench-wide'), 'wide', ['<script>alert(1)</script>', 'A'.repeat(39), '-'], letters), /script/);
  assert.doesNotMatch(label(picture('label'), { repo: '<script>', at: 0 }), /script/);
});

test('the label says what got merged last, and long names still fit', () => {
  const merge = { repo: 'valkey-glide-ruby', at: Date.parse('2026-12-30T20:38:37Z') };
  assert.equal(says(merge), 'last PR merged: valkey-glide-ruby, 31 Dec');
  const width = (repo) => Number(label(picture('label'), { ...merge, repo }).match(/width="([\d.]+)" height="22"/)[1]);
  assert.ok(width('valkey-glide-ruby') > 200);
  assert.ok(width('Some_Very.Long-Project-Name-That-Never-Ends-2000') < 395);
});

test('the plate writes with the pen of the page', () => {
  assert.match(plate(picture('plate'), 'dark'), /^<svg color="#9dbeff" /);
  assert.match(plate(picture('plate-turned'), 'light'), /^<svg color="#1f43c4" /);
});

test('reads the green squares and the newest merge', () => {
  const day = (id, date, tip) => `<td tabindex="0" data-date="${date}" id="${id}" data-level="1"></td><tool-tip id="t-${id}" for="${id}" popover="manual">${tip}</tool-tip>`;
  const html = day('a', '2026-12-31', '130 contributions on December 31st.') + day('b', '2027-01-02', 'No contributions on January 2nd.') + day('c', '2027-01-01', '26 contributions on January 1st.');
  assert.equal(newestSquare(html), '2027-01-01 00026');
  assert.throws(() => newestSquare('<html></html>'), /no green square/);
  const pr = (repo, merged_at) => ({ repository_url: `https://api.github.com/repos/x/${repo}`, pull_request: { merged_at } });
  assert.deepEqual(newestMerge([pr('a', '2026-12-01T00:00:00Z'), pr('b', '2026-12-30T20:38:37Z'), pr('c', null)]), { repo: 'b', at: Date.parse('2026-12-30T20:38:37Z') });
});

test('keeps what it knew when nobody answers, and sees commits in private repos', () => {
  const t = Date.parse('2027-01-01T18:00:00Z');
  const merge = { repo: 'b', at: t - 99 * HOUR };
  const first = sumUp({}, { online: all, square: '2027-01-01 00026', merge, notes: { names: ['ada'], last: t - HOUR } }, t);
  assert.deepEqual(first, { asked: t, up: all, names: ['ada'], merge, square: '2027-01-01 00026', last: t - HOUR });
  const later = t + 600_000;
  assert.deepEqual(sumUp(first, {}, later), { ...first, asked: later });
  assert.deepEqual(sumUp(first, { online: all.map(() => false) }, later).up, all); // all dark at once is trouble on this side
  assert.equal(sumUp(first, { square: '2027-01-01 00027' }, later).last, t + 300_000);
  assert.equal(sumUp(first, { square: '2027-01-02 00001' }, later).last, t + 300_000);
  assert.equal(sumUp(first, { square: '2027-01-01 00026' }, later).last, t - HOUR);
});

const plain = (text) => text.replace(/\x1b\]8;;[^\x1b]*\x1b\\|\x1b\[[?\d;]*[A-Za-z]/g, '');

test('the terminal version fits into a normal terminal and is over after a few seconds', () => {
  for (const views of [1, 7300, 7380, 7381, 99999]) {
    const pieces = [...show({ views, up: all, ago: 26 * 60_000 })];
    const lines = plain(pieces[0][1]).split('\n').slice(1, -1);
    assert.equal(lines.length, 23); // 80 x 24 is the smallest one people use
    assert.ok(lines.every((line) => line.length === 76));
    assert.match(plain(pieces.map(([, text]) => text).join('')), /hi, i'm harsh/);
    assert.ok(pieces.reduce((sum, [wait]) => sum + wait, 0) < 5000);
    assert.ok(Buffer.byteLength(pieces.map(([, text]) => text).join('')) < 40_000);
    assert.ok(pieces.every(([, text]) => !text.includes('?25l') || text.endsWith('\x1b[?25h'))); // stop it any time, the cursor is always there
  }
});

test('the boxes in the terminal never overflow', () => {
  for (const n of [7200, 7379, 7380]) {
    const { full, end: [x, y] } = terminalPile(n);
    assert.equal(full.reduce((a, b) => a + b), (n - 1) % TRAY);
    assert.ok(Math.max(...full) <= 27 && y >= 30 && y < 40 && x > 0 && x < 72);
  }
});

// what the four wheels show after one of the clicks
const shown = (n, click) => Number([3, 2, 1, 0].map((place) => (Math.floor(n / 10 ** place) + stops(n, place)[click]) % 10).join(''));

test('three clicks count up to the real number, also when more wheels have to move', () => {
  for (const n of [2, 9, 10, 11, 67, 68, 70, 71, 99, 100, 101, 999, 1000, 1001, 9999]) assert.deepEqual([0, 1, 2].map((click) => shown(n, click)), [n - 2, n - 1, n]);
  assert.deepEqual([0, 1].map((n) => shown(n, 2)), [0, 1]);
});

test('the wheels only turn forward', () => {
  for (let n = 0; n <= 9999; n += 1) for (const place of [0, 1, 2, 3]) {
    const [a, b, c] = stops(n, place);
    assert.ok(a >= 0 && b >= a && c >= b && (c === 0 || c === 10), `${n} ${place}`);
  }
});

test('without animations the counter shows the real number', () => {
  for (const theme of ['dark', 'light', 'small']) {
    const svg = counter(picture(`counter-${theme}`), 1068);
    assert.deepEqual([...svg.matchAll(/<g id="n\d"><use href="#d(\d)" y="0"/g)].map((m) => m[1]), ['1', '0', '6', '8']);
    assert.match(svg, /prefers-reduced-motion/);
    assert.doesNotMatch(svg, /<style><\/style>|<g id="wheels"><\/g>/);
  }
});

test('the counter goes up with every merge and never back', () => {
  const merge = (count) => ({ merge: { repo: 'json-schema', at: 2, count } });
  assert.equal(sumUp({}, merge(67), 5).merged, 67);
  assert.equal(sumUp({ merged: 67 }, merge(68), 5).merged, 68);
  assert.equal(sumUp({ merged: 68 }, merge(66), 5).merged, 68);
  assert.equal(sumUp({ merged: 68 }, {}, 5).merged, 68);
  assert.deepEqual(sumUp({}, merge(67), 5).merge, { repo: 'json-schema', at: 2 });
});
