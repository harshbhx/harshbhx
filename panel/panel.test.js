import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { draw } from './draw.js';
import { readSquares, sumFrom } from './github.js';

const files = ['wide.svg', 'phone.svg'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8'));
const wheels = (svg, key) => [...svg.matchAll(new RegExp(`id="${key}-\\d" class="([^"]*)" style="([^"]*)"`, 'g'))].map((m) => ({ how: m[1].slice(2), ...Object.fromEntries(m[2].split(';').map((p) => p.slice(2).split(':').map((v) => (v.length === 1 && /\D/.test(v) ? v : parseFloat(v))))) }));
const shows = (svg, key) => wheels(svg, key).map((w) => w.b % 10).join('');
const now = { views: 7280, npm: 5213456, speed: 98.44, merged: 67, last: 2 * 3600 + 14 * 60 + 30 };

test('every window shows its number, on the laptop and the phone picture', () => {
  for (const svg of files) {
    const s = draw(svg, now);
    assert.deepEqual(['views', 'npm', 'merged', 'h', 'min'].map((k) => shows(s, k)), ['07280', '0005213456', '067', '02', '14']);
  }
});

test('the view counter rolls on by one and never back', () => {
  const roll = (from, to) => wheels(draw(files[0], { ...now, views: to }, from), 'views').map((w) => [w.a, w.b]);
  assert.deepEqual(roll(7279, 7280), [[0, 0], [7, 7], [2, 2], [7, 8], [9, 10]]);
  assert.deepEqual(roll(9999, 10000), [[0, 1], [9, 10], [9, 10], [9, 10], [9, 10]]);
  assert.deepEqual(roll(7284, 7285).at(-1), [4, 5]);
});

test('the download wheels turn at the right speed and start at the right place', () => {
  const w = wheels(draw(files[0], now), 'npm');
  assert.ok(Math.abs(w[9].t - 10 / 98.44) < 1e-5); // the last wheel goes round once every ten downloads
  for (let i = 1; i < 10; i++) assert.ok(Math.abs(w[i - 1].t / w[i].t - 10) < 1e-3);
  w.forEach((x, i) => assert.equal(Math.floor((-x.d / x.t) * 10 + 1e-4), Number('0005213456'[i])));
});

test('the minutes go on while the page is open', () => {
  const [tens, ones] = wheels(draw(files[0], now), 'min');
  assert.deepEqual([tens.how, tens.t, tens.d, ones.how, ones.t, ones.d], ['six', 3600, -870, 'minute', 600, -270]);
});

test('after a hundred hours it says days and hours', () => {
  const s = draw(files[0], { ...now, last: 5 * 86400 + 3 * 3600 + 60 });
  assert.deepEqual([shows(s, 'h'), shows(s, 'min')], ['05', '03']);
  assert.match(s, /id="hours-min" display="none"/);
  assert.match(s, /id="days-hours">/);
  assert.match(draw(files[0], { ...now, last: 359999 }), /id="hours-min">/);
});

test('zeros in front are darker, real numbers are not', () => {
  const dark = (key, n) => wheels(draw(files[0], n), key).map((w) => (/zero/.test(w.how) ? 0 : 1)).join('');
  assert.deepEqual([dark('views', now), dark('npm', now), dark('merged', now), dark('h', now)], ['01111', '0001111111', '011', '11']);
  assert.equal(dark('views', { ...now, views: 10000 }), '11111');
});

test('a number that is too big stops at all nines', () => assert.equal(shows(draw(files[0], { ...now, merged: 1234 }), 'merged'), '999'));

test('a number nobody knows yet stays as it is in the file', () => {
  const s = draw(files[0], { views: 5 });
  for (const k of ['npm', 'merged', 'h', 'min']) assert.deepEqual(wheels(s, k), wheels(files[0], k));
});

test('only versions with my fix count', () => {
  assert.equal(sumFrom([8, 72, 2], { '7.99.9': 1, '8.72.1': 2, '8.72.2': 10, '8.72.3-alpha.1': 4, '8.79.0': 100, '9.0.0': 1000, '10.1.0': 10000 }), 11110);
  assert.throws(() => sumFrom([8, 72, 2], { '8.1.0': 5 }), /no numbers/);
});

test('reads the green squares off the page, in any order', () => {
  const day = (i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
  const html = Array.from({ length: 366 }, (_, i) => 365 - i).map((i) => `<td tabindex="0" data-ix="1" style="width: 10px" data-date="${day(i)}" id="contribution-day-component-${i % 7}-${i}" data-level="1" role="gridcell" class="ContributionCalendar-day"></td>\n<tool-tip id="tooltip-${i}" for="contribution-day-component-${i % 7}-${i}" popover="manual" class="sr-only">${i % 3 ? `1,${200 + i}` : 'No'} contributions on some day.</tool-tip>`).join('');
  const all = readSquares(html);
  assert.deepEqual([all.length, all[0], all[4], all.at(-1).date], [366, { date: '2026-01-01', count: 0 }, { date: '2026-01-05', count: 1204 }, '2027-01-01']);
  assert.throws(() => readSquares('<html>something new</html>'), /only 0 squares/);
});
