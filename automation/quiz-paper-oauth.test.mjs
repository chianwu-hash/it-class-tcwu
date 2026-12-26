import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acceptPaper, checkUsage, parseUsage, team} from './lib/quiz-paper-oauth.mjs';
const reading=()=>({slug:team,used:899999,limit:1000000,checkedAt:Date.now()});
function sample(){
  const calls=[];
  return {session:'s',version:'v',ids:['q1','q2','q3'],calls,usage:reading,
    open:()=>calls.push('open'), reload:()=>calls.push('reload'),
    submit:qid=>{ calls.push('submit '+qid);return {qid,option:'a',graded:true,returned:true}; },
    restore:qid=>{ calls.push('restore '+qid);return {qid,option:'a',graded:true}; },
    checkpoint:()=>calls.push('commit')};
}
test('one reload restores every submitted answer before checkpoint',async()=>{
  const p=sample(),r=await acceptPaper(p);
  assert.deepEqual(p.calls,['open','submit q1','submit q2','submit q3','reload','restore q1','restore q2','restore q3','commit']);
  assert(r.fields.every(x=>x.savedAfterReload));
});
test('stop at threshold, absent, stale, wrong team or invalid reading', async()=>{
  for(const delta of [{used:900000},{used:1000000},{used:'755K'},{checkedAt:Date.now()-120001},{slug:'other'},{limit:0}]){
    const p=sample();p.usage=()=>({...reading(),...delta});
    await assert.rejects(acceptPaper(p),{code:'PAUSE_ONLINE'});assert.deepEqual(p.calls,[]);
  }
  assert.throws(()=>checkUsage(null));
  assert.equal(parseUsage(team,'CDN Requests The number of cached and uncached requests received. 802,466 / 1,000,000').used,802466);
  assert.throws(()=>parseUsage(team,'CDN Requests 802K'));
});
test('changing quota or wrong restored option cannot create a receipt',async()=>{
  for(const key of ['usage','restore','grade','repeated']){
    const p=sample();
    if(key==='usage')p.usage=()=>({...reading(),used:p.calls.length>1?900000:800000});
    if(key==='restore')p.restore=qid=>({qid,graded:true,option:qid==='q2'?'b':'a'});
    if(key==='grade')p.restore=qid=>({qid,graded:false,option:'a'});
    if(key==='repeated')p.ids.push('q2');
    await assert.rejects(acceptPaper(p));assert(!p.calls.includes('commit'));
    if(key==='usage')assert.deepEqual(p.calls,['open','submit q1']);
  }
});
