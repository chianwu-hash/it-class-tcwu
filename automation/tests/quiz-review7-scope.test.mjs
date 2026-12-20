import {test} from 'node:test';
import assert from 'node:assert/strict';
import {practiceScopeOptions, paperPracticeScope, unitPracticeScope, matchesPracticeScope, practiceScopeBadge, reviewCourseScope} from '../../shared/quiz-practice-scope.mjs';
import {review8ExplanationLayout,review8ChoiceHint} from '../../shared/quiz-explanation-render.mjs';

for(const [scope,badge] of [['review7b','七下複習'],['review7a','七上複習']]){
 test(badge+'僅列於九年級自己組卷，保留卷別且不混入段考、歷屆卷或其他冊',()=>{
  for(const grade of [3,4,6,9])for(const past of [true,false])for(const compose of [true,false]){
   const options=practiceScopeOptions(grade,{past,compose});
   assert.equal(options.some(([key])=>key===scope),grade===9&&compose&&!past);
   assert.equal(options.at(-1)[0],'all');
  }
  assert.equal(practiceScopeBadge(scope,{grade:9}),badge);
  for(const [key,publisher,subject] of [['nani-science','南一','自然'],['nani-english','南一','英語'],['hanlin-math','翰林','數學'],['hanlin-chinese','翰林','國文'],['kang-history','康軒','歷史'],['kang-civics','康軒','公民'],['kang-geography','康軒','地理']]){
   const id='115-1-g9-'+scope+'-'+key;
   const catalog={course_id:id,school_year:115,volume:'9年級上學期',publisher,subject};
   assert.equal(unitPracticeScope({id,grade:9,volume:catalog.volume,subject},{id:1}),scope);
   assert.equal(paperPracticeScope({generated:true,catalog}),scope);
   assert.equal(paperPracticeScope({generated:false,catalog}),'unknown');
   for(const wrong of [{publisher:'其他'},{subject:'其他'},{grade:7},{school_year:113},{volume:'7年級下學期'}])
    assert.equal(reviewCourseScope({...catalog,...wrong}),null);
   for(const other of ['review8a','review8b','third','before','after','mixed','unknown','cap','mock-2','review7a','review7b'])
    assert.equal(matchesPracticeScope(other,scope),other===scope);
  }
  for(const [k,p] of [[scope+'-hanlin-science','翰林'],['review8a-nani-science','南一']])
   assert.equal(reviewCourseScope({id:'115-1-g9-'+k,subject:'自然',publisher:p,volume:'9年級上學期'}),null);
 });
}

test('公式改版只採相符的揭答內容，保留負號、公式、圖文排序及選項提示',()=>{
 for(const prefix of ['g9fx_','g9rv1_','g9rv2_']){
  const q={type:'single',id:prefix+'a'.repeat(40),options:['甲','乙','丙','以上皆是'].map(text=>({content:{text}}))};
  const reading='相關閱讀（依書商單元）｜測試';
  for(const origin of ['publisher','ai']){
   const source={text:'－6＋2＋4＝0，$\\sqrt{2}+1$',media:[]};
   const study={text:source.text+'\n'+reading,origin};
   assert.deepEqual(review8ExplanationLayout(q,source,study),{content:source,reading});
   assert.equal(review8ExplanationLayout(q,{...source,text:'未確認'},study),null);
   assert.equal(review8ExplanationLayout(q,source,null),null);
   assert.equal(review8ExplanationLayout(q,undefined,study),null);
   assert.equal(review8ExplanationLayout({...q,id:'g9fx_invalid'},source,study),null);
   assert.match(review8ChoiceHint(q),/其餘三個選項/);
  }
 }
});
