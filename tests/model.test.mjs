import test from 'node:test';
import assert from 'node:assert/strict';
import { weeksForBasis, nextBoard, parseBoard, fillDuration, validDate } from '../dist/model.js';

test('marks only complete weeks and validates calendar dates', () => {
  const basis = { kind: 'birth', date: '2024-02-29' };
  assert.equal(weeksForBasis(basis, '2024-03-06'), 0);
  assert.equal(weeksForBasis(basis, '2024-03-07'), 1);
  assert.equal(validDate('2025-02-29'), false);
  assert.equal(validDate('2024-02-29'), true);
});
test('age stays approximate and future weeks cannot be marked', () => {
  const basis = { kind: 'age', years: 30, on: '2026-12-02' };
  const n = weeksForBasis(basis, '2026-12-02');
  assert.equal(n, 1565);
  const board = { version: 1, basis, marked: n };
  assert.equal(nextBoard(board, '2026-12-02'), board);
  const next = nextBoard(board, '2026-12-09');
  assert.equal(next.marked, n + 1);
  assert.equal(board.marked, n);
  assert.equal(weeksForBasis({ ...basis, years: 100 }, '2026-12-02'), 4000);
});
test('saving restores the marks, not the current eligible week', () => {
  const board = { version: 1, basis: { kind: 'birth', date: '2000-01-01' }, marked: 1275 };
  assert.deepEqual(parseBoard(JSON.stringify(board)), board);
  assert.equal(parseBoard('not json'), null);
  assert.equal(parseBoard(JSON.stringify({ ...board, marked: 4001 })), null);
});
test('animation duration is proportional, bounded by five seconds', () => {
  assert.equal(fillDuration(2000), 2500);
  assert.equal(fillDuration(4000), 5000);
  assert.equal(fillDuration(5000), 5000);
});
