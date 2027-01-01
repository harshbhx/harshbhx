import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROOM } from '../worker/bench.js';
import { findLast, readGuests } from './github.mjs';
import { seat } from './names.mjs';

const issue = (number, login, more = {}) => ({ number, title: 'Carve my name', state: 'open', user: { login, type: 'User' }, ...more });

test('only people who sent the right issue get on the bench', () => {
  const got = readGuests([issue(1, 'ada'), issue(2, 'bob', { title: 'Your site is broken' }), issue(3, 'some-bot', { user: { login: 'some-bot', type: 'Bot' } }), issue(4, 'eve', { pull_request: {} }), issue(5, 'Zed-9', { title: '  carve my name please', state: 'closed' })]);
  assert.deepEqual(got, [{ name: 'ada', number: 1, open: true }, { name: 'Zed-9', number: 5, open: false }]);
});

test('nobody gets on twice, but you can come back when somebody carved over you', () => {
  const { names, already } = seat([{ name: 'ada', number: 1 }, { name: 'bob', number: 2 }, { name: 'ada', number: 3 }]);
  assert.deepEqual([names, [...already]], [['ada', 'bob'], [3]]);
  const crowd = Array.from({ length: ROOM + 5 }, (_, i) => ({ name: `guest-${i}`, number: i }));
  const back = seat([...crowd, { name: 'guest-0', number: 99 }]);
  assert.equal(back.names.length, ROOM + 6);
  assert.equal(back.already.size, 0);
});

test('finds my newest commit, not the one of somebody else', () => {
  const branch = (committedDate, login) => ({ target: { committedDate, author: { user: login && { login } } } });
  const repos = [{ refs: { nodes: [branch('2027-01-01T16:00:00Z', 'github-actions[bot]'), branch('2027-01-01T15:54:00Z', 'harshbhx')] } }, { refs: { nodes: [branch('2027-01-01T17:00:00Z', null), branch('2026-12-31T10:00:00Z', 'harshbhx')] } }];
  assert.equal(findLast(repos), Date.parse('2027-01-01T15:54:00Z'));
  assert.throws(() => findLast([{ refs: { nodes: [] } }]), /no commit of mine/);
});
