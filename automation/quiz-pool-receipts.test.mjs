import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyPoolReceipts} from './lib/quiz-pool-receipts.mjs';

const batches = ['主批', '增補', '複核'].map((name, i) => ({
  name, pool: [{question_id: 'q' + i, course_id: i === 2 ? 'math' : 'english'}]
}));
const combined = {names: ['主批', '增補'], active: 2};
const single = {names: ['複核'], active: 1};
const receipts = [combined, single];
const rows = batches.map(b => ({...b.pool[0], usable: true, enabled: true}));

test('同一筆交易涵蓋主批與增補，逐題比對不受順序影響', () => {
  assert.deepEqual(verifyPoolReceipts(batches, receipts, [...rows].reverse()),
    {batches: 3, receipts: 2, total: 3});
});

test('收據漏列增補、重複核銷或數量不符均退回', () => {
  for (const list of [[combined], [combined, combined, single],
    [{...combined, active: 1}, single], [{names: ['主批'], active: 1}, single]]) {
    assert.throws(() => verifyPoolReceipts(batches, list, rows));
  }
});

test('題數相同仍須核對題號、課程、啟用和學習來源', () => {
  for (const delta of [{question_id: 'q1'}, {question_id: 'extra'}, {course_id: 'math'},
    {enabled: false}, {usable: false}]) {
    assert.throws(() => verifyPoolReceipts(batches, receipts, [{...rows[0], ...delta}, ...rows.slice(1)]));
  }
  assert.throws(() => verifyPoolReceipts(batches, receipts, rows.slice(1)));
  assert.throws(() => verifyPoolReceipts([...batches, {...batches[0], name:'重複'}], receipts, rows));
});
