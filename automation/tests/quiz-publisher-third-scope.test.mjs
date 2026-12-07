import test from 'node:test';
import assert from 'node:assert/strict';
import {unitPracticeScope,paperPracticeScope,scopeRule} from '../../shared/quiz-practice-scope.mjs';
test('三段書商單元獨立於二段與考古選練，錯版編目不沿用範圍',()=>{
 const rows=[['hanlin','翰林','math','數學',[1,2]],['hanlin','翰林','science','自然',[1,2,3,4,5,6,7,8]],['hanlin','翰林','chinese','國文',[1,2,3,4]],['nani','南一','english','英語',[5,6,9]],...['geography','history','civics'].map((s,i)=>['kang','康軒',s,['地理','歷史','公民'][i],[5,6]])];
 for(const [publisherId,publisher,slug,subject,units] of rows){
  const c={id:`115-1-g9-publisher-third-${publisherId}-${slug}`,grade:9,school_year:'115',volume:'9年級上學期',publisher,subject};
  for(const id of units)assert.equal(unitPracticeScope(c,{id}),'third');
  assert.equal(unitPracticeScope(c,{id:99}),'unknown');
  assert.equal(paperPracticeScope({catalog:{...c,course_id:c.id,unit:'第'+units.join('、')+'單元'}}),'third');
  assert.equal(scopeRule({...c,school_year:'114'}),null);assert.equal(scopeRule({...c,publisher:'其他'}),null);
 }
 assert.equal(unitPracticeScope({id:'115-1-g9-kang-geography'},{id:3}),'after');
 assert.equal(unitPracticeScope({id:'115-1-g9-third-science'},{id:1}),'third');
});
