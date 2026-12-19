import {test} from 'node:test';
import assert from 'node:assert/strict';
import {practiceScopeOptions, paperPracticeScope, unitPracticeScope, matchesPracticeScope, practiceScopeBadge} from '../../shared/quiz-practice-scope.mjs';

test('八上複習只出現在九年級自己組卷，原有預設順序不變',()=>{
 for(const grade of [3,4,6,9]){
  for(const args of [{},{past:true},{compose:true},{past:true,compose:true}]){
   const scopes=practiceScopeOptions(grade,args);
   assert.equal(scopes.some(([id])=>id==='review8a'),grade===9&&!!args.compose&&!args.past);
   assert.equal(scopes.at(-1)[0],'all');
   if(grade===9)assert.equal(scopes[0][0],'third');
  }
 }
 assert.equal(practiceScopeBadge('review8a',{grade:9}),'八上複習');
});

test('七個原版科別以課程識別，組卷後仍屬八上，拒絕不符的版本',()=>{
 const rows=[['hanlin','翰林','math','數學'],['hanlin','翰林','science','自然'],['hanlin','翰林','chinese','國文'],['nani','南一','english','英語'],['kang','康軒','geography','地理'],['kang','康軒','history','歷史'],['kang','康軒','civics','公民']];
 for(const [pub,publisher,slug,subject] of rows){
  const id='115-1-g9-review8a-'+pub+'-'+slug;
  const catalog={course_id:id,publisher,subject,school_year:'115',volume:'9年級上學期'};
  const course={id,grade:9,subject,volume:catalog.volume};
  assert.equal(unitPracticeScope(course,{id:1}),'review8a');
  assert.equal(paperPracticeScope({catalog,generated:true}),'review8a');
  assert.equal(paperPracticeScope({catalog,generated:false}),'unknown');
  for(const wrong of [{grade:6},{school_year:114},{publisher:'其他'},{volume:'8年級下學期'},{subject:'其他'}]){
   assert.equal(paperPracticeScope({generated:true,catalog:{...catalog,...wrong}}),'unknown');
  }
 }
 for(const scope of ['before','after','third','mixed','unknown','review8b','cap','mock-2']){
  assert.ok(!matchesPracticeScope(scope,'review8a'));
  assert.ok(!matchesPracticeScope('review8a',scope));
 }
 assert.ok(matchesPracticeScope('review8a','all'));
});

import {review8ExplanationLayout,review8ChoiceHint} from '../../shared/quiz-explanation-render.mjs';

test('八上原書商詳解保留算式中間的圖片，既有題與不同版本仍使用固定解析',()=>{
 const q={id:'g9rv3_'+'a'.repeat(40),type:'single'};
 const source={text:'面積＝',media:[{kind:'image'}],layout:[{type:'paragraph',runs:[{type:'text',text:'面積＝'},{type:'image',media_index:0}]}]};
 const reading='相關閱讀（依書商單元）｜三角形';
 const study={origin:'publisher',text:source.text+'\n'+reading};
 assert.deepEqual(review8ExplanationLayout(q,source,study),{content:source,reading});
 for(const args of [[q,undefined,study],[q,source,null],[{...q,id:'prior'},source,study],[q,source,{...study,origin:'ai'}],[q,{...source,text:'舊解析'},study],[q,{...source,media:[]},study]]){
  assert.equal(review8ExplanationLayout(...args),null);
 }
});

test('複習題的「以上」依整組選項解讀，維持伺服端順序與識別碼',()=>{
 for(const prefix of ['g9rv3_','g9rv4_']){
  const q={type:'single',id:prefix+'e'.repeat(40),options:['以上皆有可能。','甲','乙','丙'].map((text,i)=>({id:String(i),content:{text}}))};
  for(let i=0;i<4;i++){
   q.options.push(q.options.shift());
   const original=structuredClone(q);
   assert.match(review8ChoiceHint(q),/其餘三個選項/);
   assert.deepEqual(q,original);
  }
  assert.equal(review8ChoiceHint({...q,id:'other'}),'');
  assert.equal(review8ChoiceHint({...q,type:'fields'}),'');
  assert.equal(review8ChoiceHint({...q,options:q.options.slice(0,3)}),'');
  for(const word of ['以上皆相同。','以上皆會。','以上皆對','以上皆否。','以上皆不可能。','以上都有可能。']){
   q.options[0].content.text=word;
   assert.match(review8ChoiceHint(q),/其餘三個選項/);
  }
  q.options[0].content.text='海拔一千公尺以上皆可種植';
  assert.equal(review8ChoiceHint(q),'');
 }
});
