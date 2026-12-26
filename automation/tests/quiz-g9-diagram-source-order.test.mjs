import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const sql = name => readFileSync(new URL('../../supabase/' + name, import.meta.url), 'utf8').replace(/\r/g, '');
const fragments = name => sql(name).split('$fragment$').filter((_, i) => i % 2);
const hashes = s => [...s.matchAll(/'([a-f0-9]{64})'/g)].map(m => m[1]);
const [, original] = fragments('quiz-cropped-choice-source-order.sql');
const [before, after] = fragments('quiz-g9-diagram-source-order.sql');

test('增加九下圖題時保留原有三年級名單，兩科各自限定課程與題號', () => {
  assert.ok(original.includes(before));
  assert.equal(new Set(hashes(before)).size, 12);
  assert.ok(after.startsWith('((' + before + ') or ('));
  const extra = after.slice(after.indexOf(' or ('));
  assert.match(extra, /d#>>'\{catalog,course_id\}'='115-2-g9-publisher-science'\s+and encode\(sha256\(convert_to\(q->>'id','UTF8'\)\),'hex'\) in \(/);
  assert.equal(hashes(extra).length, 9);
  assert.equal(new Set(hashes(after)).size, 21);
});

test('正式快照沿用本人自組卷、單選、未刪除、排除發布驗收及原有洗牌條件', () => {
  const snapshot = sql('production-snapshot/functions.sql');
  const predicate = original.replace(before, after);
  assert.equal(snapshot.split(predicate).length, 2);
});
