import test from 'node:test';
import assert from 'node:assert/strict';
import { weeksForBasis, parseBoard, fillDuration, validDate } from '../dist/model.js';

test('counts only complete weeks and validates calendar dates', () => {
  const basis = { kind: 'birth', date: '2024-02-29' };
  assert.equal(weeksForBasis(basis, '2024-03-06'), 0);
  assert.equal(weeksForBasis(basis, '2024-03-07'), 1);
  assert.equal(validDate('2025-02-29'), false);
  assert.equal(validDate('2024-02-29'), true);
});
test('an approximate age advances after another complete week', () => {
  const basis = { kind: 'age', years: 30, on: '2026-12-02' };
  const n = weeksForBasis(basis, '2026-12-02');
  assert.equal(n, 1565);
  assert.equal(weeksForBasis(basis, '2026-12-09'), n + 1);
});
test('the week count can exceed the 4,000-square board', () => {
  const basis = { kind: 'birth', date: '1946-12-05' };
  assert.equal(weeksForBasis(basis, '2026-12-05'), 4174);
  assert.equal(weeksForBasis(basis, '2026-12-12'), 4175);
});

test('the existing saved board can be reused to derive current weeks', () => {
  const board = { version: 1, basis: { kind: 'birth', date: '2000-01-01' }, marked: 1275 };
  const restored = parseBoard(JSON.stringify(board));
  assert.deepEqual(restored, board);
  assert.equal(weeksForBasis(restored.basis, '2026-12-03'), 1404);
  assert.notEqual(weeksForBasis(restored.basis, '2026-12-03'), restored.marked);
  assert.equal(parseBoard('not json'), null);
  assert.equal(parseBoard(JSON.stringify({ ...board, marked: 4001 })), null);
});
test('animation duration is proportional, bounded by five seconds', () => {
  assert.equal(fillDuration(2000), 2500);
  assert.equal(fillDuration(4000), 5000);
  assert.equal(fillDuration(5000), 5000);
});
