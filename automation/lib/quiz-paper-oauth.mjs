import assert from 'node:assert/strict';

export const team = 'chianwu-4755s-projects';
export function checkUsage(reading, now = Date.now()) {
  const {slug, used, limit, checkedAt} = reading ?? {};
  if (slug !== team || !Number.isSafeInteger(used) || used < 0 ||
      limit !== 1_000_000 || !Number.isSafeInteger(checkedAt) ||
      now < checkedAt || now - checkedAt > 120000 || used >= 900000) {
    const err = new Error(used >= 900000 ? 'CDN 已達 90%，暫停線上驗收' : 'CDN 用量無法確認，暫停線上驗收');
    err.code = 'PAUSE_ONLINE';
    throw err;
  }
  return reading;
}

export function parseUsage(slug, text, checkedAt = Date.now()) {
  const match = text.replace(/\s+/g, ' ').match(/CDN Requests The number of cached and uncached requests[^/]*? ([\d,]+) \/ 1,000,000\b/);
  const value = match?.[1];
  if (!value || !/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)) return checkUsage(null);
  return checkUsage({slug, used:Number(value.replaceAll(',', '')), limit:1000000, checkedAt});
}

// One authenticated page per paper. Never certify a partially restored paper.
export async function acceptPaper({session, version, ids, usage, open, submit, reload, restore, checkpoint}) {
  assert(session && version && ids.length && ids.length <= 20);
  assert(ids.every(id=>typeof id==='string' && id.length) && new Set(ids).size===ids.length);
  const start = checkUsage(await usage(true));
  await open();
  const fields = [];
  for (const qid of ids) {
    checkUsage(await usage(false));
    const row = await submit(qid);
    assert(row?.qid === qid && row.option && row.returned === true && row.graded === true);
    fields.push({...row, savedAfterReload:false});
  }
  const end = checkUsage(await usage(true));
  await reload();
  for (const row of fields) {
    checkUsage(await usage(false));
    const actual = await restore(row.qid);
    assert.equal(actual.qid, row.qid);
    assert.equal(actual.option, row.option);
    assert.equal(actual.graded, true);
    row.savedAfterReload = true;
  }
  const receipt = {session, version, fields, reloads:1, usage:[start,end]};
  await checkpoint(receipt);
  return receipt;
}
