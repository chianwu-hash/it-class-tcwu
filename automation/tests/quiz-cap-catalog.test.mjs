import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pastPaperDisplays} from '../../shared/quiz-past-catalog.mjs';
import {practiceScopeOptions, matchesPastScope, paperPracticeScope, practiceScopeBadge} from '../../shared/quiz-practice-scope.mjs';
const papers=['國文','社會','英語','數學','自然'].map(subject=>({
 id:'cap-'+subject,grade:9,catalog:{examType:'cap',examYear:115,sourceYear:'114-2',subject}
}));
test('歷屆會考依正考年份顯示，僅出現在已有會考的九年級考古卷',()=>{
 const scopes=(grade,past,rows)=>practiceScopeOptions(grade,{past,papers:rows}).filter(([id])=>id==='cap');
 assert.deepEqual(scopes(9,true,papers),[['cap','歷屆會考']]);
 for(const args of [[6,true,papers],[9,false,papers],[9,true,[]],[9,true,[{...papers[0],grade:6}]]])assert.deepEqual(scopes(...args),[]);
 const display=pastPaperDisplays(papers);
 for(const p of display){
  assert.equal(p.displayTitle,'115年國中教育會考 '+p.subject);
  assert.equal(practiceScopeBadge(paperPracticeScope(p,{past:true}),{grade:9,past:true}),'歷屆會考');
 }
});
test('會考與模擬考、各次段考、未分類卷分開，全部仍可查詢',()=>{
 const mock={grade:9,catalog:{examType:'mock',regionalSession:2}};
 for(const p of [...papers,{...papers[0],catalog:{...papers[0].catalog,exam:2,practice_scope:'before'}}]){
  for(const s of ['all','before','after','third','mock','mock-2','cap'])assert.equal(matchesPastScope(p,s),s==='all'||s==='cap');
 }
 for(const p of [mock,{grade:9},{grade:9,catalog:{exam:2}}])assert.equal(matchesPastScope(p,'cap'),false);
 assert.equal(matchesPastScope(mock,'mock-2'),true);
});
