import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { draw } from './draw.js';
import { readSquares, sumUp } from './github.js';

const files = ['wide.svg', 'phone.svg'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8'));
const wheels = (svg, key) => [...svg.matchAll(new RegExp(`id="${key}-\\d" style="--a:(\\d+);--b:(\\d+)"`, 'g'))].map((m) => [Number(m[1]), Number(m[2])]);
const now = { views: 7280, days: 280, merged: 67, hours: 2, streak: 112 };

test('every window shows its number', () => {
  for (const svg of files) {
    const s = draw(svg, now);
    assert.deepEqual(wheels(s, 'views').map((w) => w[1]), [0, 7, 2, 8, 0]);
    assert.deepEqual(wheels(s, 'days').map((w) => w[1]), [2, 8, 0]);
    assert.deepEqual(wheels(s, 'merged').map((w) => w[1]), [0, 6, 7]);
    assert.deepEqual(wheels(s, 'hours').map((w) => w[1]), [0, 0, 2]);
  }
});

test('the view counter rolls on by one and never back', () => {
  assert.deepEqual(wheels(draw(files[0], now, 7279), 'views'), [[0, 0], [7, 7], [2, 2], [7, 8], [9, 10]]);
  assert.deepEqual(wheels(draw(files[0], { ...now, views: 10000 }, 9999), 'views'), [[0, 1], [9, 10], [9, 10], [9, 10], [9, 10]]);
  assert.deepEqual(wheels(draw(files[0], { ...now, views: 7285 }, 7284), 'views').at(-1), [4, 5]);
});

test('a number that is too big stops at all nines', () => assert.deepEqual(wheels(draw(files[0], { ...now, merged: 1234 }), 'merged').map((w) => w[1]), [9, 9, 9]));

test('a number nobody knows yet stays as it is in the file', () => assert.deepEqual(wheels(draw(files[0], { views: 5 }), 'days'), wheels(files[0], 'days')));

test('after four days away the last window shows the longest streak', () => {
  const s = draw(files[0], { ...now, hours: 100 });
  assert.match(s, /id="label-hours" display="none"/);
  assert.match(s, /id="label-streak">/);
  assert.deepEqual(wheels(s, 'hours').map((w) => w[1]), [1, 1, 2]);
  assert.match(draw(files[0], { ...now, hours: 99 }), /id="label-hours">/);
});

test('reads the green squares off the page, in any order', () => {
  const day = (i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
  const html = Array.from({ length: 366 }, (_, i) => 365 - i).map((i) => `<td tabindex="0" data-ix="1" style="width: 10px" data-date="${day(i)}" id="contribution-day-component-${i % 7}-${i}" data-level="${i % 3 ? 1 : 0}" role="gridcell" class="ContributionCalendar-day"></td>\n<tool-tip id="tooltip-${i}" for="contribution-day-component-${i % 7}-${i}" popover="manual" class="sr-only">${i % 3 ? '1,2' + String(i).padStart(2, '0').slice(-2) : 'No'} contributions on some day.</tool-tip>`).join('');
  const all = readSquares(html);
  assert.equal(all.length, 366);
  assert.equal(all[0].date, '2026-01-01');
  assert.deepEqual(all[3].count, 0);
  assert.deepEqual(all[4].count, 1204);
  const sum = sumUp(all);
  assert.deepEqual([sum.days, sum.streak, sum.latest.date], [244, 2, '2027-01-01']);
});

test('says so when the page looks different one day', () => assert.throws(() => readSquares('<html>something new</html>'), /only 0 squares/));
