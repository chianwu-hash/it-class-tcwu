import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acceptPaper, checkUsage, parseUsage, readUsageDetail, team} from './lib/quiz-paper-oauth.mjs';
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

test('usage is captured once even if the dashboard refreshes immediately', async()=>{
  const text='CDN Requests\nThe number of cached and uncached requests received. 807,124 / 1,000,000';
  let reads=0, releases=0;
  const page={waitForFunction:async(fn,options,source)=>{
    const doc={body:{get innerText(){ return ++reads===1?text:'807K'; }}};
    const ctx={document:doc,location:{origin:'https://vercel.com',pathname:'/'+team+'/~/usage'},source};
    const {runInNewContext}=await import('node:vm');
    const value=runInNewContext('('+fn.toString()+')(source)',ctx);
    return {jsonValue:async()=>value,dispose:async()=>{releases++;}};
  }};
  assert.equal((await readUsageDetail(page)).used,807124);
  assert.equal(reads,1);
  assert.equal(releases,1);
  await assert.rejects(readUsageDetail(page),{code:'PAUSE_ONLINE'});
  assert.equal(releases,2);
});
test('ambiguous dashboard state blocks the next action and cannot certify a paper', async()=>{
  const row='CDN Requests The number of cached and uncached requests received. 900,000 / 1,000,000';
  const snap={origin:'https://vercel.com',path:'/'+team+'/~/usage',row:row.replace('900,000','899,999'),at:Date.now()};
  for(const delta of [{row},{origin:'https://example.invalid'},{path:'/other/~/usage'},{at:undefined},{at:Date.now()-120001},{row:null},{row:'900K'},null]){
    const p=sample();
    p.usage=()=>p.calls.length<4?reading():readUsageDetail({
      waitForFunction:async()=>{if(!delta)throw new Error('timeout');return {jsonValue:async()=>({...snap,...delta})};}
    });
    await assert.rejects(acceptPaper(p),{code:'PAUSE_ONLINE'});
    assert.deepEqual(p.calls,['open','submit q1','submit q2','submit q3']);
  }
});
