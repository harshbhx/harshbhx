import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { carve, seat } from './bench.mjs';
import { draw, label, stamp } from './draw.mjs';
import { PROJECTS } from './projects.mjs';
import { findLast, findNewest, lastMerge, newestMerge, readBadge, readGuests, readTests } from './sources.mjs';
import { sumUp } from './update.mjs';

const file = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const files = ['wide.svg', 'phone.svg'].map(file);
const shows = (svg, key) => [...svg.matchAll(new RegExp(`id="${key}-\\d" class="w[^"]*" style="--b:(\\d)"`, 'g'))].map((m) => m[1]).join('');
const dark = (svg, key) => [...svg.matchAll(new RegExp(`id="${key}-\\d" class="(w[^"]*)"`, 'g'))].map((m) => (m[1] === 'w zero' ? 0 : 1)).join('');
const lamps = (svg) => [...svg.matchAll(/id="lamp-\d+" class="lamp([^"]*)"/g)].map((m) => (m[1] === ' off' ? 0 : 1)).join('');
const written = (svg, id) => [...svg.match(new RegExp(`<g id="${id}"[^>]*>(.*?)</g><!--/${id}-->`))[1].split('fill="#f5f9ff"').at(-1).matchAll(/#s(\d+)"/g)].map((m) => String.fromCharCode(m[1])).join('');

const HOUR = 3_600_000;
const checked = Date.parse('2027-01-01T16:10:00Z');
const all = PROJECTS.map(() => true);
const merge = { repo: 'valkey-glide-ruby', at: Date.parse('2026-12-30T20:38:37Z') };
const n = { views: 7312, up: all, tests: { a: 4500, b: 1828 }, merge, last: checked - 2 * HOUR - 14.5 * 60_000, checked };

test('every window shows its number, on the laptop and the phone picture', () => {
  for (const svg of files) assert.deepEqual(['views', 'up', 'tests', 'h', 'min'].map((k) => shows(draw(svg, n), k)), ['07312', '13', '6328', '02', '14']);
});

test('zeros in front are darker, real numbers are not', () => {
  const s = draw(files[0], n);
  assert.deepEqual(['views', 'up', 'tests', 'h'].map((k) => dark(s, k)), ['01111', '11', '1111', '11']);
  assert.equal(dark(draw(s, { ...n, views: 10000, tests: { a: 42 } }), 'views'), '11111');
  assert.equal(dark(draw(s, { ...n, tests: { a: 42 } }), 'tests'), '0011');
  assert.equal(shows(draw(files[0], { ...n, tests: { a: 12345 } }), 'tests'), '9999');
});

test('there is one lamp for every project, and it goes dark when the project is down', () => {
  for (const svg of files) {
    assert.equal(lamps(draw(svg, n)), '1'.repeat(PROJECTS.length));
    const s = draw(svg, { ...n, up: all.map((_, i) => i !== 3 && i !== 12) });
    assert.equal(lamps(s), '1110111111110');
    assert.equal(shows(s, 'up'), '11');
    assert.equal(lamps(draw(s, n)), '1'.repeat(PROJECTS.length)); // and it comes back
  }
});

test('after a hundred hours it says days and hours', () => {
  const s = draw(files[0], { ...n, last: checked - 123 * HOUR });
  assert.deepEqual([shows(s, 'h'), shows(s, 'min')], ['05', '03']);
  assert.match(s, /id="hours-min" display="none"/);
  assert.match(s, /id="days-hours">/);
});

test('the stamp says when it was checked, in every month', () => {
  assert.equal(stamp(checked), 'checked 1 Jan, 21:40 India time');
  for (let m = 0; m < 12; m++) {
    const at = Date.UTC(2027, m, 28, 19, 5);
    for (const svg of files) assert.equal(written(draw(svg, { ...n, checked: at, last: at }), 'stamp'), stamp(at).replaceAll(' ', ''));
  }
});

test('the label says what got merged last, and long names still fit', () => {
  assert.equal(label(merge), 'last PR merged: valkey-glide-ruby, 31 Dec');
  for (const svg of files) {
    assert.equal(written(draw(svg, n), 'tape'), 'lastPRmerged:valkey-glide-ruby,31Dec');
    const long = draw(svg, { ...n, merge: { repo: 'Some_Very.Long-Project-Name-That-Never-Ends-2000', at: checked } });
    const width = Number(long.match(/<g id="tape".*?width="([\d.]+)"/)[1]);
    assert.ok(width < (svg === files[0] ? 560 : 340), `${width} px`);
  }
});

test('adds the new views to the ones from before, and never goes back', () => {
  const found = { views: 21, up: all, tests: { a: 1 }, merge, commit: checked - HOUR, square: '2027-01-01 000024', names: [] };
  const first = sumUp({}, found, checked);
  assert.deepEqual([first.views, first.last], [7300, checked - HOUR]);
  assert.equal(sumUp(first, { ...found, views: 0 }, checked + HOUR).views, 7300);
});

test('keeps what it knew when a source gives no answer', () => {
  const first = sumUp({}, { views: 21, up: all, tests: { a: 1, b: 2 }, merge, commit: checked - HOUR, square: '2027-01-01 000024', names: ['x'] }, checked);
  assert.deepEqual(sumUp(first, {}, checked + HOUR), { ...first, checked: checked + HOUR });
  assert.deepEqual(sumUp(first, { tests: { b: 5 } }, checked + HOUR).tests, { a: 1, b: 5 });
  assert.deepEqual(sumUp(first, { up: all.map(() => false) }, checked + HOUR).up, all);
  assert.deepEqual(sumUp(first, { merge: { repo: 'older', at: merge.at - 1 } }, checked + HOUR).merge, merge);
  assert.throws(() => sumUp({}, { views: 1, up: all, merge }, checked), /no number for last/);
});

test('private commits count from the green square, public ones from their own time', () => {
  const old = { views: 7300, up: all, merge, last: checked - 9 * HOUR, square: '2027-01-01 000024', checked };
  const later = checked + HOUR;
  assert.equal(sumUp(old, { commit: old.last, square: '2027-01-01 000030' }, later).last, checked + HOUR / 2);
  assert.equal(sumUp(old, { commit: checked + 600_000, square: '2027-01-01 000030' }, later).last, checked + 600_000);
  assert.equal(sumUp(old, { commit: old.last, square: '2027-01-02 000001' }, later).last, checked + HOUR / 2);
  assert.equal(sumUp(old, { commit: old.last, square: old.square }, later).last, old.last);
});

test('finds my newest commit, not the one of the job that draws this', () => {
  const branch = (committedDate, login) => ({ target: { committedDate, author: { user: login && { login } } } });
  const repos = [{ refs: { nodes: [branch('2027-01-01T16:00:00Z', 'github-actions[bot]'), branch('2027-01-01T15:54:00Z', 'harshbhx')] } }, { refs: { nodes: [branch('2027-01-01T17:00:00Z', null), branch('2026-12-31T10:00:00Z', 'harshbhx')] } }];
  assert.equal(findLast(repos), Date.parse('2027-01-01T15:54:00Z'));
  assert.throws(() => findLast([{ refs: { nodes: [] } }]), /no commit of mine/);
});

test('reads the view badge, the green squares, the tests and the newest merge', () => {
  assert.equal(readBadge('<text x="40" y="14">Profile views</text><text x="86" y="15">1,234</text><text x="86" y="14">1,234</text>'), 1234);
  assert.throws(() => readBadge('<svg/>'), /no number/);
  const day = (date, contributionCount) => ({ date, contributionCount });
  assert.equal(findNewest([{ contributionDays: [day('2026-12-30', 5), day('2026-12-31', 130)] }, { contributionDays: [day('2027-01-01', 0)] }]), '2026-12-31 000130');
  assert.equal(readTests('gavel-auction', 'More than 4,500 test cases run on every pull request'), 4500);
  assert.equal(readTests('halo', 'alt="tests: 91 unit + 25 e2e"'), 116);
  assert.throws(() => readTests('probate', 'nothing here'), /doesn't say/);
  const pr = (repo, merged_at) => ({ repository_url: `https://api.github.com/repos/x/${repo}`, pull_request: { merged_at } });
  assert.deepEqual(newestMerge([pr('a', '2026-12-01T00:00:00Z'), pr('b', '2026-12-30T20:38:37Z'), pr('c', null)]), { repo: 'b', at: merge.at });
});

test('looks for the newest merge without the token, because GitHub lets a job search in its own repo only', async (t) => {
  const items = [{ repository_url: 'https://api.github.com/repos/x/b', pull_request: { merged_at: '2026-12-30T20:38:37Z' } }];
  t.mock.method(globalThis, 'fetch', async (_, { headers }) => Response.json({ items: headers.authorization ? [] : items }));
  const before = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'job';
  try { assert.equal((await lastMerge()).repo, 'b'); } finally { if (before === undefined) delete process.env.GITHUB_TOKEN; else process.env.GITHUB_TOKEN = before; }
});

// ---------------------------------------------------------------- the bench
const benches = { wide: file('bench-wide.svg'), phone: file('bench-phone.svg') };
const issue = (number, login, more = {}) => ({ number, title: 'Carve my name', state: 'open', user: { login, type: 'User' }, ...more });
const cuts = (svg) => (svg.match(/<g transform="translate\([^>]*scale\([^>]*>/g) ?? []).length;
const crowd = (many) => Array.from({ length: many }, (_, i) => ({ name: `guest-${i}`, number: i }));

test('only people who sent the right issue get on the bench', () => {
  const got = readGuests([issue(1, 'ada'), issue(2, 'bob', { title: 'Your site is broken' }), issue(3, 'some-bot', { user: { login: 'some-bot', type: 'Bot' } }), issue(4, 'eve', { pull_request: {} }), issue(5, 'Zed-9', { title: '  carve my name please', state: 'closed' })]);
  assert.deepEqual(got, [{ name: 'ada', number: 1, open: true }, { name: 'Zed-9', number: 5, open: false }]);
});

test('nobody gets on twice, but you can come back when somebody carved over you', () => {
  const { names, already } = seat([{ name: 'ada', number: 1 }, { name: 'bob', number: 2 }, { name: 'ada', number: 3 }]);
  assert.deepEqual([names, [...already]], [['ada', 'bob'], [3]]);
  const back = seat([...crowd(60), { name: 'guest-0', number: 99 }]);
  assert.equal(back.names.length, 61);
  assert.equal(back.already.size, 0);
});

test('every name keeps its place when new people come', () => {
  const where = (svg, name) => svg.split('<g transform=').find((g) => [...g.matchAll(/#k(\d+)-/g)].map((m) => String.fromCharCode(m[1])).join('') === name)?.match(/^"[^"]*"/)[0];
  for (const [layout, svg] of Object.entries(benches)) {
    const names = crowd(12).map((g) => g.name);
    const spot = where(carve(svg, layout, names), 'guest-3');
    assert.ok(spot);
    assert.equal(where(carve(svg, layout, [...names, 'x', 'y', 'z']), 'guest-3'), spot);
  }
});

test('the bench is never fuller than it can be, and an empty one is fine', () => {
  for (const [layout, svg] of Object.entries(benches)) {
    const mine = cuts(carve(svg, layout, []));
    const full = cuts(carve(svg, layout, crowd(500).map((g) => g.name))) - mine;
    assert.ok(full >= 20 && full <= 30, `${full} names`);
    assert.equal(cuts(carve(carve(svg, layout, ['a', 'b']), layout, ['a', 'b', 'c'])) - mine, 3); // drawing again on a finished one works too
  }
});

test('a strange name can not break the picture', () => {
  const s = carve(benches.wide, 'wide', ['<script>alert(1)</script>', 'A'.repeat(39), '-']);
  assert.doesNotMatch(s, /script/);
});
