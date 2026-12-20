import {attemptMathLookup} from './quiz-math-display.mjs';
import {celebratePastFlower,stopPastFlowerCelebration} from './past-flower-celebration.mjs';
import {afterGardenReward} from './garden-unlock-notice.mjs?v=20261102-grade9-release';
import {initPastExamUI} from './quiz-past-ui.mjs?v=20261107-boolean-choice';
import {createAuthenticatedTransport} from './quiz-transport.mjs?v=20261029-batch4';
import {createMediaScope,configureQuizMedia} from './quiz-media.mjs';
import {initImageLightbox} from './image-lightbox.js';
import {provideNavIdentity} from './quiz-nav-identity.mjs';
import {readPastStudyEntry,assertPastStudySource,assertPastStudySnapshot} from './quiz-past-study-entry.mjs';
import {quizError} from './quiz-api.mjs?v=20261030-question-reports';
const messages={invalid_response:'答案格式不符，請修改後再送出。',answer_too_fast:'請先看清這一組題目，再送出答案。',paper_unavailable:'這份考古題尚未開放，或不適用目前年級。',roster_required:'請使用名冊中的學生帳號。',student_required:'此入口僅供學生作答，教師請使用預覽入口。',attempt_unavailable:'無法讀取這次作答，請重新選擇試卷。',submission_conflict:'這組已有儲存紀錄，請更新後查看。'};
Object.assign(messages,{draft_conflict:'另一個分頁已更新這次作答。請先保留本頁內容，再重新開啟查看最新草稿。',invalid_draft:'草稿內容超出限制或格式不符，請保留本頁並檢查作答。',attempt_complete:'這次作答已完成，請另開一次作答。',version_changed:'作答版本不符，請重新開啟這次作答。'});
export function initPastExam({selectors,server}){
 const root=document.getElementById(selectors.container),lock=document.getElementById(selectors.lock),content=document.getElementById(selectors.content);
 const template=root.innerHTML;let user=null,generation=0,ui=null,scope=null,state=null,transport=null,viewed=new Map();
 async function rpc(action,data={}){if(!transport)throw Error('請先登入。');try{return await transport('/rest/v1/rpc/quiz_past_action',{p_action:action,p_data:{paper_id:server.paperId,...data}});}catch(e){if(e.code==='invalid_response'||e.message==='invalid_response')e.code='invalid_response';e.message=messages[e.code]||messages[e.message]||'資料尚未確認，請更新或用同一份答案重試。';throw e;}}
 const clear=()=>{stopPastFlowerCelebration();generation++;scope?.dispose();scope=null;ui?.clear();ui=null;state=null;viewed.clear();document.getElementById('lightbox-close')?.click();root.replaceChildren();content.hidden=true;lock.hidden=false;};
 const onView=gid=>{if(!state||viewed.has(gid))return;const token=generation;const promise=rpc('view',{attempt_id:state.attemptId,group_id:gid}).catch(e=>{if(token===generation){viewed.delete(gid);root.querySelector('#status').textContent=e.message;}});viewed.set(gid,promise);};
 const updateScope=()=>{scope?.dispose();const token=generation,aid=state.attemptId;scope=createMediaScope({context:{user:user.user.id,attempt:aid},valid:()=>generation===token&&state?.attemptId===aid,read:async url=>transport('/functions/v1/quiz-media',{action:'read',url,attempt_id:aid})});scope.science = state.title?.includes('自然');
 const current=attemptMathLookup(scope,transport,aid);configureQuizMedia(url=>current.resolve(url));};
 const request=async(route,packet)=>{
  const token=generation;let next;
  if(route==='/api/draft'){
   const saved=await rpc('save_draft',{attempt_id:state.attemptId,version:packet.version,revision:packet.revision,groups:packet.groups,current_group:packet.currentGroup,request_id:packet.requestId});
   if(token!==generation)throw Error('登入身分已變更。');if(saved.snapshot)state=saved.snapshot;return saved;
  }
  if(route==='/api/resume')next=await rpc('resume',{attempt_id:state.attemptId});
  else if(route==='/api/reset')next=await rpc('restart',{request_id:packet.requestId});
  else{await viewed.get(packet.groupId);next=await rpc('submit',{attempt_id:state.attemptId,version:packet.version,group_id:packet.groupId,request_id:packet.requestId,responses:packet.responses,confirmed:packet.confirmed});}
  if(token!==generation)throw Error('登入身分已變更。');const earned=route==='/api/submit'&&!state.practice?.flowerCount&&next.practice?.flowerCount===1&&next.practice?.earnedByThisAttempt===true;const changed=state.attemptId!==next.attemptId;state=next;if(changed){viewed.clear();updateScope();}const url=new URL(location.href);url.searchParams.set('attempt',state.attemptId);history.replaceState(null,'',url);if(earned){const courseId=`grade${next.identity?.grade||new URL(location.href).pathname.match(/grade([3469])/)[1]}-115-1`;celebratePastFlower(courseId);afterGardenReward(courseId);}return next;
 };
 initImageLightbox({root,selector:'[data-image-lightbox]',resolveImageSource:image=>scope.resolve(image.dataset.quizMediaUrl)});
 return {async handleAuthChange(session){
  if(user?.user?.id===session?.user?.id&&ui)return;clear();user=session;if(!session?.user)return;
  const token=generation;const auth=await import('./auth.js');if(token!==generation)return;
  transport=createAuthenticatedTransport({auth,getSession:()=>user});
  try{
   const studyEntry=readPastStudyEntry(location.href,server.paperId);
   if(studyEntry){const catalog=await rpc('list');if(token!==generation)return;assertPastStudySource(studyEntry,catalog);}
   const aid=new URLSearchParams(location.search).get('attempt');
   const next=await rpc(aid?'resume':'start',aid?{attempt_id:aid}:{request_id:crypto.randomUUID()});if(token!==generation)return;
   assertPastStudySnapshot(studyEntry,next);
   state=next;const url=new URL(location.href);url.searchParams.set('attempt',state.attemptId);history.replaceState(null,'',url);viewed.clear();root.innerHTML=template;content.hidden=false;lock.hidden=true;updateScope();
   provideNavIdentity({userId:user.user.id,email:user.user.email,row:next.identity?.enrollment||next.identity,lookupIfIncomplete:true});
   root.querySelector('#paper-title').textContent=next.title;
   if(root.querySelector('#paper-policy')&&next.policy){const p=next.policy;root.querySelector('#paper-policy').textContent=p.automaticPoints===0?"本卷採保存作答與官方參考自我核對，不自動計分或開出考古花。":`本卷自動核對共${p.automaticPoints}分；單次完整作答達60%，同卷同學期首次達標開出1朵考古花。`;root.querySelector('#paper-exclusions').textContent=`開放作答與畫圖題共${p.manualPoints}分採自我核對，不列入自動分數；${p.blockedFields}個暫停欄位共${p.blockedPoints}分不影響完成。`;}
   document.title=next.title+'・考前練功坊';
   const reportRequest=async(_action,data)=>{try{const result=await transport('/rest/v1/rpc/quiz_question_report',{p_data:data});if(token!==generation)throw Error('登入身分已變更。');return result;}catch(e){if(e.code)e.message=quizError(e.code);throw e;}};
   ui=initPastExamUI({root,request,getMediaScope:()=>scope,resolveAsset:url=>scope.resolve(url),resolveTextbook:async url=>{
    const aid=state.attemptId,version=state.version,context=generation;
    const result=await transport('/functions/v1/quiz-media',{action:'textbook',url,kind:'past',attempt_id:aid,version_id:version});
    if(context!==generation||state?.attemptId!==aid||state?.version!==version)throw Error('登入身分或題目已變更。');
    return result.url;
   },onView,reportRequest});ui.load(next,{initialGroup:studyEntry?.groupId});
  }catch(e){if(token!==generation)return;lock.querySelector('[role="status"]').textContent=e.message;}
 },destroy(){clear();user=null;transport=null;}};
}
