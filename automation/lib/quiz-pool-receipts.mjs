import assert from 'node:assert/strict';

// A release transaction can cover several candidate batches. Compare exact
// membership against the live readback for this release series only.
export function verifyPoolReceipts(batches, receipts, live) {
  const expected = new Map();
  const pending = new Map();
  assert.ok(Array.isArray(batches) && batches.length, '缺少題庫清單');
  for (const {name, pool} of batches) {
    assert.ok(typeof name === 'string' && name && !pending.has(name), '批次名稱缺少或重複');
    assert.ok(Array.isArray(pool) && pool.length, '批次沒有題目');
    pending.set(name, pool.length);
    for (const {question_id: id, course_id: course} of pool) {
      assert.ok(typeof id === 'string' && id && typeof course === 'string' && course, '缺少題號或課程');
      assert.ok(!expected.has(id), '同一題目列入多批');
      expected.set(id, course);
    }
  }
  for (const {names, active} of receipts) {
    assert.ok(Array.isArray(names) && names.length, '收據未列批次');
    let count = 0;
    for (const name of names) {
      assert.ok(pending.has(name), '收據指向不存在或已核銷的批次');
      count += pending.get(name);
      pending.delete(name);
    }
    assert.equal(count, active, '收據題數與涵蓋批次不符');
  }
  assert.equal(pending.size, 0, '仍有批次未核銷');
  const total = expected.size;
  for (const {question_id: id, course_id: course, usable, enabled} of live) {
    assert.ok(usable === true && enabled === true, '題目或學習來源未啟用');
    assert.ok(expected.has(id) && expected.get(id) === course, '正式題目重複、多出或課程不符');
    expected.delete(id);
  }
  assert.equal(expected.size, 0, '正式讀回缺題');
  return {batches: batches.length, receipts: receipts.length, total};
}
