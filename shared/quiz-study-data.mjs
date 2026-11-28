import {isSavedMedia} from './quiz-media.mjs';
import {reviewedStudyReference} from './quiz-study-page-corrections.mjs';

// sequence is source ordering metadata, not a navigation or authorization boundary.
export const textbookBookPages=(pages,bookId)=>pages.filter(p=>p.bookId===bookId).slice().sort((a,b)=>
 Number.isInteger(a.ordinal)&&Number.isInteger(b.ordinal)?a.ordinal-b.ordinal:a.printedPages[0]-b.printedPages[0]);
export const textbookPageLabel=page=>page.label||page.printedPages.join('–');
export const textbookPageCaption=page=>{const label=textbookPageLabel(page);return(page.section?page.section+'・':'')+(/^[0-9A-Za-z]+(?:[-–][0-9A-Za-z]+)?$/.test(label)?'第'+label+'頁':label);};

// Server-disclosed, version-bound data only; reviewed errata use disclosed pages.
export function readQuizStudy(snapshot,kind){
 const value=snapshot?.study,attempt=kind==='past'?snapshot?.attemptId:snapshot?.attempt_id,version=kind==='past'?snapshot?.version:snapshot?.version_id;
 const empty={pages:[],references:{},explanations:{}};
 if(![1,2].includes(value?.schema)||value.kind!==kind||value.attemptId!==attempt||value.versionId!==version||typeof value.packageId!=='string')return empty;
 if(!Array.isArray(value.pages)||!value.references||!value.explanations)return empty;
 const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=160;
 let pages=value.pages.filter(p=>p&&typeof p.id==='string'&&typeof p.bookId==='string'&&typeof p.sequence==='string'&&isSavedMedia(p.url)&&Array.isArray(p.printedPages)&&p.printedPages.every(n=>Number.isInteger(n)&&n>0)&&
  (value.schema===1?p.printedPages.length>0:text(p.label)&&text(p.section)&&text(p.bookTitle)&&Number.isInteger(p.ordinal)&&p.ordinal>0));
 if(value.schema===2){
  const books=[...new Set(pages.map(p=>p.bookId))];
  if(value.expectedPageCount!==pages.length||pages.length!==value.pages.length||new Set(pages.map(p=>p.bookId+':'+p.id)).size!==pages.length||new Set(pages.map(p=>p.bookId+':'+p.ordinal)).size!==pages.length||books.some(id=>{const order=pages.filter(p=>p.bookId===id).map(p=>p.ordinal);return Math.min(...order)!==1||Math.max(...order)!==order.length;}))pages=[];
 }
 const references={},explanations={},groups=kind==='past'?snapshot.groups||[]:snapshot.document?.questions||[];
 for(const q of groups){
  const ref=value.schema===1?reviewedStudyReference(kind,q.id,value.references[q.id],pages):value.references[q.id];
  if(value.schema===2&&ref&&typeof ref.bookId==='string'&&typeof ref.primaryId==='string'&&Array.isArray(ref.referenceIds)&&ref.referenceIds.includes(ref.primaryId)&&ref.referenceIds.every(id=>pages.some(p=>p.bookId===ref.bookId&&p.id===id))){
   const fields=kind==='past'?(q.fields||[]).flatMap(f=>{const field=Array.isArray(ref.fields)?ref.fields.find(x=>x&&x.questionId===f.id):null;return field&&pages.some(p=>p.bookId===ref.bookId&&p.id===field.pageId)?[{selector:'[data-study-question-id='+JSON.stringify(f.id)+']',pageId:field.pageId,label:'第（'+f.label+'）小題'}]:[];}):[];
   references[q.id]={bookId:ref.bookId,primaryId:ref.primaryId,referenceIds:[...new Set(ref.referenceIds)],fields,mediaKey:attempt+':'+version+':'+value.packageId,key:attempt+':'+version+':'+value.packageId+':'+q.id};
  }else if(value.schema===1&&ref&&typeof ref.bookId==='string'&&Number.isInteger(ref.primary)&&Array.isArray(ref.references)&&ref.references.includes(ref.primary)&&ref.references.every(n=>pages.some(p=>p.bookId===ref.bookId&&p.printedPages.includes(n)))){
   const fields=kind==='past'?(q.fields||[]).flatMap(f=>{const field=Array.isArray(ref.fields)?ref.fields.find(x=>x&&x.questionId===f.id):null;return field&&pages.some(p=>p.bookId===ref.bookId&&p.printedPages.includes(field.page))?[{selector:'[data-study-question-id='+JSON.stringify(f.id)+']',page:field.page,label:'第（'+f.label+'）小題'}]:[];}):[];
   references[q.id]={bookId:ref.bookId,primary:ref.primary,references:[...new Set(ref.references)],fields,mediaKey:attempt+':'+version+':'+value.packageId,key:attempt+':'+version+':'+value.packageId+':'+q.id};
  }
  const disclosed=kind==='past'?Boolean(snapshot.records?.[q.id]):snapshot.reviews?.some(r=>r.question_id===q.id);
  if(!disclosed)continue;
  for(const id of kind==='past'?(q.fields||[]).map(f=>f.id):[q.id]){
   const e=value.explanations[id];if(typeof e?.text==='string'&&e.text.trim()&&e.text.length<=12000&&['ai','publisher','official'].includes(e.origin))explanations[id]={text:e.text,origin:e.origin};
  }
 }
 return {pages,references,explanations};
}

export const studySourceLabel=origin=>origin==='ai'?'解題說明由 AI 整理。':origin==='publisher'?'解題說明依書商資料整理。':'解題說明依官方參考資料整理。';
