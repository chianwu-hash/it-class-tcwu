import {createAuthenticatedTransport} from './quiz-transport.mjs?v=20261029-batch4';
export async function createPastCatalogReader(getSession){
 const auth=await import('./auth.js'),transport=createAuthenticatedTransport({auth,getSession});
 return async()=>{const data=await transport('/rest/v1/rpc/quiz_past_action',{p_action:'list',p_data:{}});return data.papers;};
}
export function pastPaperDisplay(p){
 const fallback=p.id==='dingxi-114-1-g3-exam1-science'?{subject:'自然',sourceYear:'114-1',exam:1,edition:'康軒',range:'第1–2單元'}:{};
 const c={...fallback,...p.catalog};
 if(p.grade===9 && c.examType==='cap'){
  const year=Number.isInteger(c.examYear) && c.examYear>0 ? c.examYear+'年' : '';
  return {...c,id:p.id,title:p.title,grade:p.grade,enabled:p.enabled!==false,shortTitle:year+'國中教育會考 '+(c.subject||'')};
 }
 if(p.grade===9 && c.examType==='mock'){
  const n=c.regionalSession;
  const label=Number.isInteger(n)&&n>=1&&n<=4?'第'+n+'次模擬考':'模擬考';
  const year=String(c.sourceYear||'').split('-')[0];
  return {...c,id:p.id,title:p.title,grade:p.grade,enabled:p.enabled!==false,shortTitle:year+'學年度 九年級'+label+' '+(c.subject||'')};
 }
 return {...c,id:p.id,title:p.title,grade:p.grade,enabled:p.enabled!==false,shortTitle:`${(c.sourceYear||'').replace('-1','上')}${({3:'三',4:'四',6:'六',9:'九'}[p.grade]||p.grade)}年級${p.grade===9?(Number.isInteger(c.exam)&&c.exam>0?`第${c.exam}次段考`:'考古題'):c.exam===1?'期中':c.exam===2?'期末':''}${c.subject||''}`};
}

export function pastPaperDisplays(papers) {
 const details = papers.map(pastPaperDisplay);
 const titleCounts = new Map();
 for (const { shortTitle } of details) {
  titleCounts.set(shortTitle, (titleCounts.get(shortTitle) ?? 0) + 1);
 }
 return details.map(paper => ({
  ...paper,
  displayTitle: (titleCounts.get(paper.shortTitle) > 1 && paper.title) || paper.shortTitle
 }));
}
