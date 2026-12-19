import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pastPaperDisplay} from '../../shared/quiz-past-catalog.mjs';
import {practiceScopeOptions, paperPracticeScope, matchesPastScope, practiceScopeBadge} from '../../shared/quiz-practice-scope.mjs';
import {splitPastVideo} from '../../shared/quiz-past-video.mjs';
const mock=n=>({id:'mock'+n,grade:9,enabled:true,catalog:{examType:'mock',regionalSession:n,exam:2,sourceYear:'114-1',practice_scope:'after',subject:'數學'}});
test('模擬考只列入九年級考古卷的實際考次，獨立於段考與自組',()=>{
 const papers=[mock(2),mock(2),mock(4),{grade:9,catalog:{exam:2}}];
 const scopes=(grade,past)=>practiceScopeOptions(grade,{past,papers}).map(([id])=>id);
 assert.deepEqual(scopes(9,true),['third','after','before','mock-2','mock-4','all']);
 assert.deepEqual(scopes(9,false),['third','after','before','all']);
 assert.ok(!scopes(6,true).includes('mock-2'));
 for(const n of [1,2,3,4]){
  const doc=mock(n),p=pastPaperDisplay(doc);
  assert.match(p.shortTitle,new RegExp('第'+n+'次模擬考'));
  const scope=paperPracticeScope(p,{past:true});
  assert.equal(practiceScopeBadge(scope,{grade:9,past:true}),'第'+n+'次模擬考');
  for(const selected of scopes(9,true))assert.equal(matchesPastScope(p,selected),selected==='all'||selected==='mock-'+n);
 }
 assert.equal(matchesPastScope(papers[3],'mock-2'),false);
 assert.equal(matchesPastScope({grade:9},'mock-2'),false);
 assert.equal(matchesPastScope(mock(null),'after'),false);
 assert.equal(matchesPastScope({grade:9},'after'),true);
});
test('解析末尾只辨識完整的 YouTube 時間連結',()=>{
 const url='https://www.youtube.com/watch?v=abcdefghijk&t=65s';
 const prefix='解題步驟\n解說影片：';
 assert.deepEqual(splitPastVideo(prefix+url),{text:'解題步驟',video:{href:url,label:'看這題的解說影片（YouTube，1:05）↗'}});
 for(const input of ['javascript:alert(1)',url+'&x=1',url.replace('.com','.com.example'),url+'\n其他',url.replace('65','-1')]){
  assert.equal(splitPastVideo(prefix+input).video,null);
 }
});
