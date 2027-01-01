import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { draw } from './draw.js';
import { readSquares } from './github.js';
import { PROJECTS } from './projects.js';

const files = ['wide.svg', 'phone.svg'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8'));
const style = (text) => Object.fromEntries(text.split(';').map((p) => p.slice(2).split(':').map((v, i) => (i ? parseFloat(v) : v))));
const wheels = (svg, key) => [...svg.matchAll(new RegExp(`id="${key}-\\d" class="w ?([^"]*)" style="([^"]*)"`, 'g'))].map((m) => ({ how: m[1], ...style(m[2]) }));
const shows = (svg, key) => wheels(svg, key).map((w) => w.b % 10).join('');
const lamps = (svg) => [...svg.matchAll(/id="lamp-\d+" class="lamp([^"]*)"/g)].map((m) => (m[1] === ' off' ? 0 : 1)).join('');
const all = PROJECTS.map(() => true);
const now = { views: 7280, up: all, merged: 67, last: 2 * 3600 + 14 * 60 + 30 };

test('every window shows its number, on the laptop and the phone picture', () => {
  for (const svg of files) assert.deepEqual(['views', 'up', 'merged', 'h', 'min'].map((k) => shows(draw(svg, now), k)), ['07280', '13', '067', '02', '14']);
});

test('the view counter rolls on by one and never back', () => {
  const roll = (from, to) => wheels(draw(files[0], { ...now, views: to }, from), 'views').map((w) => [w.a, w.b]);
  assert.deepEqual(roll(7279, 7280), [[0, 0], [7, 7], [2, 2], [7, 8], [9, 10]]);
  assert.deepEqual(roll(9999, 10000), [[0, 1], [9, 10], [9, 10], [9, 10], [9, 10]]);
  assert.deepEqual(roll(7284, 7285).at(-1), [4, 5]);
});

test('there is one lamp for every project, and it goes dark when the project is down', () => {
  for (const svg of files) {
    assert.equal(lamps(draw(svg, now)), '1'.repeat(PROJECTS.length));
    const s = draw(svg, { ...now, up: all.map((_, i) => i !== 3 && i !== 12) });
    assert.equal(lamps(s), '1110111111110');
    assert.equal(shows(s, 'up'), '11');
    assert.equal(lamps(draw(s, now)), '1'.repeat(PROJECTS.length)); // and it comes back
  }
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
  assert.deepEqual(['views', 'up', 'merged', 'h'].map((k) => dark(k, now)), ['01111', '11', '011', '11']);
  assert.equal(dark('views', { ...now, views: 10000 }), '11111');
});

test('a number that is too big stops at all nines', () => assert.equal(shows(draw(files[0], { ...now, merged: 1234 }), 'merged'), '999'));

test('what nobody knows yet stays as it is in the file', () => {
  const s = draw(files[0], { views: 5 });
  for (const k of ['up', 'merged', 'h', 'min']) assert.deepEqual(wheels(s, k), wheels(files[0], k));
  assert.equal(lamps(s), lamps(files[0]));
});

test('reads the green squares off the page, in any order', () => {
  const day = (i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
  const html = Array.from({ length: 366 }, (_, i) => 365 - i).map((i) => `<td tabindex="0" data-ix="1" style="width: 10px" data-date="${day(i)}" id="contribution-day-component-${i % 7}-${i}" data-level="1" role="gridcell" class="ContributionCalendar-day"></td>\n<tool-tip id="tooltip-${i}" for="contribution-day-component-${i % 7}-${i}" popover="manual" class="sr-only">${i % 3 ? `1,${200 + i}` : 'No'} contributions on some day.</tool-tip>`).join('');
  const days = readSquares(html);
  assert.deepEqual([days.length, days[0], days[4], days.at(-1).date], [366, { date: '2026-01-01', count: 0 }, { date: '2026-01-05', count: 1204 }, '2027-01-01']);
  assert.throws(() => readSquares('<html>something new</html>'), /only 0 squares/);
});
