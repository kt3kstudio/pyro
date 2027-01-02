import assert from 'node:assert/strict';
import test from 'node:test';
import { S, again, frontier, isDone, isOpen, isSkipped, markDone, mayPass, oldest, reach, skip, skipped, triesOf } from './progress.ts';

test('師匠に通してもらうと次が開き、残しておけるのは3問まで', () => {
  reach(5);
  assert.deepEqual([frontier(), isOpen(5), isOpen(6)], [5, true, false]);
  again(5); again(5);
  assert.equal(triesOf(5), 2);
  S.moves = [[0, 1]];
  skip(5);
  assert.deepEqual([frontier(), isSkipped(5), isDone(5), isOpen(5), isOpen(6), isOpen(7), triesOf(5), S.moves.length], [6, true, false, true, true, false, 0, 0]);
  markDone(6); skip(7); skip(8);
  assert.deepEqual([skipped(), oldest(), mayPass(9), frontier()], [3, 5, 'behind', 9]);
  markDone(5);                                             // 1つ解けば、また飛ばせる
  assert.deepEqual([skipped(), oldest(), mayPass(9), frontier()], [2, 7, 'pass', 9]);
  reach(60);
  assert.equal(mayPass(60), 'alone');                      // 鳥をどうするかは、飛ばせない
});
