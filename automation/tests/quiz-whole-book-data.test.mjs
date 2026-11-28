import test from 'node:test';
import assert from 'node:assert/strict';
import {readQuizStudy,textbookBookPages,textbookPageCaption} from '../../shared/quiz-study-data.mjs';

const image='https://quiz-media.invalid/00000000-0000-4000-8000-000000000001/'+'a'.repeat(64);
function snapshot(){return {attemptId:'a',version:'v',groups:[{id:'g',fields:[{id:'f',label:'1'}]}],records:{},study:{
 schema:2,kind:'past',attemptId:'a',versionId:'v',packageId:'p',expectedPageCount:4,
 pages:[
  {id:'l1-36',bookId:'b',sequence:'1',printedPages:[36],label:'36',section:'第一課',ordinal:1,bookTitle:'合成教冊',url:image},
  {id:'l3-cover',bookId:'b',sequence:'2',printedPages:[],label:'62-1',section:'第三課單字',ordinal:2,bookTitle:'合成教冊',url:image},
  {id:'l3-36',bookId:'b',sequence:'3',printedPages:[36],label:'36',section:'第三課',ordinal:3,bookTitle:'合成教冊',url:image},
  {id:'other',bookId:'other',sequence:'1',printedPages:[36],label:'36',section:'其他教材',ordinal:1,bookTitle:'其他教冊',url:image}
 ],references:{g:{bookId:'b',primaryId:'l3-36',referenceIds:['l3-36'],fields:[{questionId:'f',pageId:'l3-36'}]}},
 explanations:{f:{text:'送答後才可見的固定解析',origin:'ai'}}}};}
test('整本頁序保留重複印刷頁、非數字章首頁及未引用頁，不混入其他書',()=>{
 const s=snapshot(),read=readQuizStudy(s,'past'),pages=textbookBookPages(read.pages,'b');
 assert.deepEqual(pages.map(p=>p.id),['l1-36','l3-cover','l3-36']);
 assert.equal(read.references.g.primaryId,'l3-36');
 assert.equal(read.references.g.fields[0].pageId,'l3-36');
 assert.equal(textbookPageCaption(pages[1]),'第三課單字・第62-1頁');
 assert.deepEqual(read.explanations,{});
 s.records.g={};assert.equal(readQuizStudy(s,'past').explanations.f.text,'送答後才可見的固定解析');
});
test('同頁碼其他書不能代替指定原頁；未知頁、來源版本或外部圖片不能建立引用',()=>{
 for(const mutate of [
  s=>{s.study.references.g.primaryId='other';s.study.references.g.referenceIds=['other'];},
  s=>{s.study.references.g.referenceIds.push('missing');},
  s=>{s.study.versionId='old';},
  s=>{s.study.pages.find(p=>p.id==='l3-36').url='https://example.com/image.webp';},
  s=>{s.study.pages.find(p=>p.id==='l3-36').label='';}
 ]){const s=snapshot();mutate(s);assert.deepEqual(readQuizStudy(s,'past').references,{});}
});
test('整本索引缺未引用頁或重複頁序時也拒絕，不能默默縮成引用頁集合',()=>{
 for(const mutate of [s=>s.study.pages.shift(),s=>{s.study.pages[1].ordinal=1;},s=>{s.study.pages[0].label='';},s=>{s.study.pages[2].ordinal=4;}]){
  const s=snapshot();mutate(s);assert.deepEqual(readQuizStudy(s,'past'),{pages:[],references:{},explanations:{}});
 }
});
test('索引故障隱藏教材，不抹去已允許的答後解析',()=>{
 for(const mutate of [s=>{s.study.pages[0].bookTitle='x'.repeat(161);},s=>{s.study.pages[0].label=' '.repeat(161)+'36';},s=>{s.study.pages[2].ordinal=4;}]){
  const s=snapshot();s.records.g={};mutate(s);const value=readQuizStudy(s,'past');
  assert.deepEqual(value.pages,[]);assert.deepEqual(value.references,{});assert.equal(value.explanations.f.text,'送答後才可見的固定解析');
 }
});
