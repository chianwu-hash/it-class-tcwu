import {test} from 'node:test';
import assert from 'node:assert/strict';
import {practiceScopeOptions, reviewCourseScope, unitPracticeScope, matchesPracticeScope, paperPracticeScope, practiceScopeBadge} from '../../shared/quiz-practice-scope.mjs';

test('九下只在九年級自組卷顯示，維持三段預設',()=>{
 for (const grade of [3,4,6,9])for(const compose of [false,true])for(const past of [false,true]){
  const scopes=practiceScopeOptions(grade,{compose,past}).map(([key])=>key);
  assert.equal(scopes.includes('review9b'),grade===9&&compose&&!past);
  if(grade===9)assert.equal(scopes[0],'third');
 }
 assert(!matchesPracticeScope('mixed','review9b'));
 assert.equal(practiceScopeBadge('review9b',{grade:9}),'九下單元');
});
test('九下依七科、書商及冊別判定，舊卷和考古卷不變',()=>{
 for(const [key,subject,publisher] of [['math','數學','翰林'],['science','自然','翰林'],['chinese','國文','翰林'],['english','英語','南一'],['geography','地理','康軒'],['civics','公民','康軒'],['history','歷史','康軒']]){
  const c={id:'115-2-g9-publisher-'+key,subject,grade:9,volume:'9年級下學期'};
  assert.equal(unitPracticeScope(c,{id:1}),'review9b');
  assert.equal(paperPracticeScope({catalog:{...c,publisher},generated:true}),'review9b');
  assert.notEqual(paperPracticeScope({catalog:c,generated:true},{past:true}),'review9b');
  for(const bad of [{publisher:'其他'},{volume:'9年級上學期'},{grade:6},{school_year:114},{subject:'其他'},{id:c.id+'-extra'}])assert.equal(reviewCourseScope({...c,...bad}),null);
 }
});
