import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { draw, stamp } from './draw.mjs';
import { PROJECTS } from './projects.mjs';
import { findLast, findNewest, readBadge } from './sources.mjs';
import { sumUp } from './update.mjs';

const files = ['wide.svg', 'phone.svg'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8'));
const shows = (svg, key) => [...svg.matchAll(new RegExp(`id="${key}-\\d" class="w[^"]*" style="--b:(\\d)"`, 'g'))].map((m) => m[1]).join('');
const dark = (svg, key) => [...svg.matchAll(new RegExp(`id="${key}-\\d" class="(w[^"]*)"`, 'g'))].map((m) => (m[1] === 'w zero' ? 0 : 1)).join('');
const lamps = (svg) => [...svg.matchAll(/id="lamp-\d+" class="lamp([^"]*)"/g)].map((m) => (m[1] === ' off' ? 0 : 1)).join('');
const stamped = (svg) => [...svg.match(/<g id="stamp"[^>]*>(.*?)<\/g>/)[1].matchAll(/#s(\d+)"/g)].map((m) => String.fromCharCode(m[1])).join('');

const HOUR = 3_600_000;
const checked = Date.parse('2027-01-01T16:10:00Z');
const all = PROJECTS.map(() => true);
const n = { views: 7312, up: all, merged: 67, last: checked - 2 * HOUR - 14.5 * 60_000, checked };

test('every window shows its number, on the laptop and the phone picture', () => {
  for (const svg of files) assert.deepEqual(['views', 'up', 'merged', 'h', 'min'].map((k) => shows(draw(svg, n), k)), ['07312', '13', '067', '02', '14']);
});

test('zeros in front are darker, real numbers are not', () => {
  const s = draw(files[0], n);
  assert.deepEqual(['views', 'up', 'merged', 'h'].map((k) => dark(s, k)), ['01111', '11', '011', '11']);
  assert.equal(dark(draw(s, { ...n, views: 10000 }), 'views'), '11111');
  assert.equal(shows(draw(files[0], { ...n, merged: 1234 }), 'merged'), '999');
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
    for (const svg of files) assert.equal(stamped(draw(svg, { ...n, checked: at, last: at })), stamp(at).replaceAll(' ', ''));
  }
});

test('adds the new views to the ones from before, and never goes back', () => {
  const found = { views: 21, up: all, merged: 67, commit: checked - HOUR, square: '2027-01-01 000024' };
  const first = sumUp({}, found, checked);
  assert.deepEqual([first.views, first.merged, first.last], [7300, 67, checked - HOUR]);
  assert.equal(sumUp(first, { ...found, views: 0 }, checked + HOUR).views, 7300);
});

test('keeps the last number when a source gives no answer', () => {
  const first = sumUp({}, { views: 21, up: all, merged: 67, commit: checked - HOUR, square: '2027-01-01 000024' }, checked);
  assert.deepEqual(sumUp(first, {}, checked + HOUR), { ...first, checked: checked + HOUR });
  assert.deepEqual(sumUp(first, { up: all.map(() => false) }, checked + HOUR).up, all);
  assert.throws(() => sumUp({}, { views: 1, up: all, merged: 67 }, checked), /no number for last/);
});

test('private commits count from the green square, public ones from their own time', () => {
  const old = { views: 7300, up: all, merged: 67, last: checked - 9 * HOUR, square: '2027-01-01 000024', checked };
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

test('reads the view badge and the green squares', () => {
  assert.equal(readBadge('<text x="40" y="14">Profile views</text><text x="86" y="15">1,234</text><text x="86" y="14">1,234</text>'), 1234);
  assert.throws(() => readBadge('<svg/>'), /no number/);
  const day = (date, contributionCount) => ({ date, contributionCount });
  assert.equal(findNewest([{ contributionDays: [day('2026-12-30', 5), day('2026-12-31', 130)] }, { contributionDays: [day('2027-01-01', 0)] }]), '2026-12-31 000130');
});
