import { initNavbarAuth } from './navbar-auth.js';
import { createQuizRequest } from './quiz-api.mjs?v=20261102-learning';
import { provideNavIdentity } from './quiz-nav-identity.mjs';
import { quizPageGrade, quizLibraryPath, quizStudentRedirect } from './quiz-grade-route.mjs?v=20261102-grade9-release';
import { initWrongQuestions } from './quiz-wrong-questions.mjs?v=20261102-learning';
import { localPoolContext, initComposer, paperUrl } from './quiz-compose.mjs?v=20261029-batch4';
import {comparePapers,paperRange,paperTitle,paperMix,isExtension,paperDifficulty} from './quiz-paper-display.mjs';
import {difficultyAdjustment} from './quiz-difficulty.mjs';
import {createPastCatalogReader,pastPaperDisplays} from './quiz-past-catalog.mjs?v=20261128-catalog-titles';
import { onTestIdentityChange } from './test-identity-state.mjs?v=20261030-identity-sync';
import {workshopCourse} from './quiz-workshop-config.mjs';
import {isReviewScope,matchesPastScope,practiceScopeOptions,paperPracticeScope,paperPracticeScopeBasis,matchesPracticeScope,practiceScopeBadge} from './quiz-practice-scope.mjs';
import {initLibraryHome,groupLibraryCards} from './quiz-library-home.mjs';
import {subjectMark,decorateSubjectCards} from './quiz-subject-visual.mjs';

let currentSession = null, generation = 0, papers = [], busy = false, studentView=false, reloadAfter=false, focusPaperId=null;
const el = id => document.getElementById(id);
const pageGrade = quizPageGrade(location.pathname);
const pageCourse = workshopCourse(pageGrade);
let practiceScope=pageGrade===9?'third':'after';
el('grade-filter').value = String(pageGrade);
const localContext = localPoolContext();
const request = await createQuizRequest({ getSession: () => currentSession, local: Boolean(localContext), localStudent: localContext?.student });
const composer = initComposer({request,context:localContext});
const ownSection=document.createElement('section');ownSection.id='my-papers-section';ownSection.className='paper-collection collection-own';ownSection.hidden=true;ownSection.setAttribute('aria-labelledby','my-papers-title');
ownSection.innerHTML='<header class="collection-heading"><span class="collection-label">自己選範圍</span><h2 id="my-papers-title" tabindex="-1">我的自組卷 <span id="my-papers-count" class="collection-count"></span></h2><p>依科目、複習範圍與角色卷名找到練習，整理試卷，並接著作答。</p></header><p id="my-papers-empty" class="collection-empty" hidden>目前沒有符合篩選條件的自組卷，按「我要自組卷」試試看。</p><div id="my-papers" class="papers"></div>';
const presetSection=document.createElement('section');presetSection.id='system-papers-section';presetSection.className='paper-collection collection-preset';presetSection.setAttribute('aria-labelledby','system-papers-title');
presetSection.innerHTML='<header class="collection-heading"><span class="collection-label">已準備好的練習</span><h2 id="system-papers-title">老師準備的卷 <span id="system-papers-count" class="collection-count"></span></h2><p>各科 10 題或 20 題練習卷。</p></header><p id="system-papers-empty" class="collection-empty" hidden>目前沒有符合篩選條件的老師準備的卷。</p>';
el('cloud-papers').before(presetSection);presetSection.append(el('cloud-papers'));presetSection.before(ownSection);
const hasPastExams=Boolean(pageCourse?.pastExams)&&!localContext;
let pastPapers=[],pastCatalogError=false;
const readPastCatalog=hasPastExams?await createPastCatalogReader(()=>currentSession):null;
const pastSection=document.createElement('section');pastSection.id='past-papers-section';pastSection.className='paper-collection collection-past';pastSection.hidden=true;pastSection.setAttribute('aria-labelledby','past-papers-title');
pastSection.innerHTML='<header class="collection-heading"><h2 id="past-papers-title">考古題專區 <span id="past-papers-count" class="collection-count">0卷</span></h2><p>'+(pageCourse?.pastCatalogIntro||'')+'依照歷年原卷練習，保留各次成績；同一份試卷首次完整達標可取得一朵考古花。</p></header><p id="past-papers-empty" class="collection-empty">目前沒有符合篩選條件的考古題。</p><div id="past-papers" class="papers"></div><details id="past-unopened-section"><summary>未開放區 <span id="past-unopened-count" class="collection-count">0卷</span></summary><p>已整理的其他考古題暫不開放作答，既有成績與考古花紀錄仍保留。</p><div id="past-unopened" class="papers"></div></details>';
presetSection.after(pastSection);
if(hasPastExams&&pageGrade===9){
 const learning=document.createElement('a');learning.id='past-learning-entry';learning.className='home-compose-link';learning.href='/grade9/115-1/learning.html';learning.textContent='完成原卷後，主動選學習重點再練習';
 pastSection.querySelector('.collection-heading').append(learning);
}
// Compose returns the saved card in the library shape; insert it instead of reloading the whole list.
document.addEventListener('quiz-paper-saved',e=>{const paper=e.detail?.paper;if(paper?.id&&!busy&&studentView){papers=[...papers.filter(p=>p.id!==paper.id),paper];render();return;}if(busy)reloadAfter=true;else load({refreshComposer:false,refreshWrong:false});});
const wrongQuestions = initWrongQuestions({request,pageGrade,getUserId:()=>currentSession?.user?.id,onExtension:composer?.extend,canExtend:catalog=>composer?.canExtend(catalog),externalNavigation:true});
const viewFromHash=()=>location.hash==='#wrong'?'wrong':location.hash==='#mine'?'mine':hasPastExams&&location.hash==='#past-exams'?'past':'preset';
let activeView=viewFromHash();
const tabs=document.createElement('div');tabs.className='library-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','選擇練習方式');
const views=[['preset','老師準備的卷','system-papers-section'],...(hasPastExams?[['past','考古題專區','past-papers-section']]:[]),['mine','自己組卷','my-papers-section'],['wrong','我的錯題','wrong-panel']];
tabs.classList.toggle('has-past-exams',hasPastExams);
for(const [view,label,panel] of views){
 const b=document.createElement('button');b.type='button';b.id='tab-'+view;b.textContent=label;b.dataset.view=view;b.setAttribute('role','tab');b.setAttribute('aria-controls',panel);tabs.append(b);const p=el(panel);p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id);p.tabIndex=-1;b.addEventListener('click',()=>showView(view));
 b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const buttons=[...tabs.children],i=buttons.indexOf(b),n=buttons.length,next=e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'?1:n-1))%n;buttons[next].focus();buttons[next].click();});
}
el('cloud-library').querySelector('.filters').before(tabs);
const scopeBox=document.createElement('section');scopeBox.id='practice-scope';scopeBox.className='practice-scope';
scopeBox.innerHTML='<h2>選擇複習範圍</h2><div class="practice-scope-options" role="group" aria-label="複習範圍"></div><p>之前的卷仍可複習，已開始的練習可以繼續完成。</p>';
let pastScope='all';
let reviewScope=null;
const separatePastScope=()=>pageGrade===9&&activeView==='past';
function showScopeButtons(){
 const group=scopeBox.querySelector('.practice-scope-options');
 const separate=separatePastScope();
 const compose=activeView==='mine';
 const options=practiceScopeOptions(pageGrade,{past:separate,papers:pastPapers,compose})
  .filter(([value])=>(!value.startsWith('review7')&&value!=='review9b')||composer.hasReview(value));
 const key=options.map(([value])=>value).join(',');
 if(separate&&!options.some(([value])=>value===pastScope))pastScope='all';
 const selected=separate?pastScope:compose&&reviewScope?reviewScope:practiceScope;
 if(group.dataset.past===String(separate)&&group.dataset.options===key){
  for(const button of group.children)button.setAttribute('aria-pressed',String(button.dataset.scope===selected));
  return;
 }
 group.dataset.past=String(separate);group.dataset.options=key;
 group.replaceChildren();
 for(const [value,label] of options){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;button.dataset.scope=value;
  button.setAttribute('aria-pressed',String(value===selected));
  button.addEventListener('click',()=>{
   if(separate)pastScope=value;
   else{
    if(composer.setPracticeScope(value)===false)return;
    reviewScope=isReviewScope(value)?value:null;
    if(!reviewScope)practiceScope=value;
   }
   for(const other of group.children)other.setAttribute('aria-pressed',String(other===button));
   render();
  });
  group.append(button);
 }
}
showScopeButtons();
tabs.before(scopeBox);composer.setPracticeScope(practiceScope);
const continueBox=document.createElement('section');continueBox.id='continue-practice';continueBox.className='continue-practice';continueBox.hidden=true;el('compose-entry').before(continueBox);
const home=initLibraryHome({tabs,scopeBox,ownSection,continueBox});
function applyView(){
 if(activeView==='mine'&&studentView&&Number(pageGrade)===9)composer.ensureCatalog().then(showScopeButtons);
 showScopeButtons();ownSection.hidden=activeView!=='mine'||!studentView;presetSection.hidden=activeView!=='preset';pastSection.hidden=activeView!=='past'||!studentView;el('wrong-panel').hidden=activeView==='wrong'?false:true;scopeBox.hidden=activeView==='wrong';el('cloud-library').querySelector('.filters').hidden=activeView==='wrong';el('cloud-status').hidden=activeView==='wrong';for(const b of tabs.children){const selected=b.dataset.view===activeView;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;}}
function showView(view){activeView=views.some(v=>v[0]===view)?view:'preset';history.replaceState(null,'',location.pathname+location.search+(activeView==='wrong'?'#wrong':activeView==='mine'?'#mine':activeView==='past'?'#past-exams':''));applyView();wrongQuestions.activate(activeView==='wrong');}
function focusOwnPaper(){if(activeView!=='mine'||!focusPaperId)return;const card=[...el('my-papers').querySelectorAll('[data-session-id]')].find(n=>n.dataset.sessionId===focusPaperId);if(card){const folder=card.closest('details');if(folder)folder.open=true;card.querySelector('.paper-start').focus();focusPaperId=null;}}
document.addEventListener('quiz-show-own',e=>{el('subject-filter').value='';showView('mine');scopeBox.querySelector('[data-scope="all"]').click();render();focusPaperId=e.detail.sessionId;el('my-papers-title').focus();focusOwnPaper();el('cloud-status').textContent='已切到全部範圍與全部科目，方便找到剛儲存的自組卷。';});
addEventListener('hashchange',()=>showView(viewFromHash()));
const node = (tag, text, className) => {
  const n = document.createElement(tag); if (text !== undefined) n.textContent = text;
  if (className) n.className = className; return n;
};
const subjectIcons = { '國語':'fa-book-open','國文':'fa-book-open','地理':'fa-earth-asia','歷史':'fa-landmark','公民':'fa-scale-balanced', '英語':'fa-language', '數學':'fa-calculator', '社會':'fa-earth-asia', '自然':'fa-leaf' };
function render() {
  showScopeButtons();
  home.sync();
  el('cloud-papers').replaceChildren();
  clearPastPapers();
  el('my-papers').replaceChildren();ownSection.dataset.enabled=String(Boolean(composer&&studentView));ownSection.hidden=ownSection.dataset.enabled!=='true';
  const subject = el('subject-filter').value;
  const shown = papers.filter(p => p.catalog?.volume?.startsWith(String(pageGrade)) && (!subject || p.catalog?.subject === subject));
  const filtered=shown.filter(p=>{
    const scope=paperPracticeScope(p);
    if(p.generated&&reviewScope)return scope===reviewScope;
    return matchesPracticeScope(scope,practiceScope)||scope==='unknown';
  });
  const scopeEmpty='這個範圍目前沒有已開放的卷，可以切換其他範圍複習。';
  el('system-papers-empty').textContent=scopeEmpty;el('my-papers-empty').textContent=scopeEmpty;
  shown.splice(0,shown.length,...filtered);
  shown.sort(comparePapers);
  const isSupplement=p=>!p.generated&&![10,20].includes(p.total);
  const supplements=shown.filter(isSupplement);
  const supplementList=node('div',undefined,'papers');
  const ownCount=shown.filter(p=>p.generated).length;
  const presetCount=shown.length-ownCount-supplements.length;
  el('my-papers-empty').hidden=ownCount>0;
  el('my-papers-count').textContent=`${ownCount}卷`;el('system-papers-count').textContent=`${presetCount}卷`;el('system-papers-empty').hidden=presetCount>0;
  for (const p of shown) {
    const a = node('article', undefined, 'paper-card'); a.dataset.subject = p.catalog?.subject || '';
    a.dataset.source=p.generated?'own':'preset';
    a.dataset.kind=isExtension(p)?'extension':p.generated?'self':'preset';
    a.dataset.sessionId=p.id;
    const classification=paperPracticeScope(p);a.dataset.practiceScope=classification;
    const header = node('div', undefined, 'paper-card-header'), icon = node('span', undefined, 'subject-icon');
    const symbol = node('i', undefined, `fa-solid ${subjectIcons[p.catalog?.subject] || 'fa-book'}`); symbol.setAttribute('aria-hidden','true'); icon.append(symbol);
    const title = node('div'); title.append(node('span',isExtension(p)?'錯題延伸':p.generated?'自組卷':'老師準備的卷','paper-source-label'),node('p', p.catalog?.subject || '單元練習', 'paper-subject'), node('h3',p.generated?paperRange(p):p.catalog?.unit||p.title));
    header.append(icon,title); a.append(header);
    const body = node('div', undefined, 'paper-card-body');
    body.append(node('p',practiceScopeBadge(classification,{grade:pageGrade,basis:paperPracticeScopeBasis(p)}),'paper-scope-badge'));
    const level=paperDifficulty(p);body.append(node('p',`${p.total} 題${level?'・'+level:''}`,'meta paper-difficulty'));
    if(p.generated)body.append(node('p',paperTitle(p),'paper-name'));
    const progress = node('progress'); progress.max = p.total; progress.value = p.answered;
    progress.setAttribute('aria-label', `已答 ${p.answered} 題，共 ${p.total} 題`);
    body.append(node('p', `已作答 ${p.answered}／${p.total} 題${p.answered ? `・答對 ${p.correct} 題` : ''}`, 'paper-progress-label'), progress);
    const mix=paperMix(p);
    const adjustment=difficultyAdjustment(p.distribution);if(adjustment)body.append(node('p',adjustment,'meta paper-adjustment'));
    const link = node('a', p.answered === p.total ? '查看作答與解析' : p.answered ? '接續練功 →' : '開始練功 →', 'paper-start');
    link.href = paperUrl(p.id,localContext); body.append(link);
    if(p.generated||mix){
      const manage=node('details',undefined,'paper-manage'),summary=node('summary','試卷詳情');manage.append(summary);body.append(manage);
      if(mix)manage.append(node('p',mix,'meta paper-mix'));
      if(p.generated){
      manage.append(node('p',`試卷已儲存｜${new Date(p.saved_at).toLocaleString('zh-TW')}`,'meta'));
      const status=node('p');status.setAttribute('role','status');manage.append(status);
      const remove=node('button','刪除試卷','paper-delete');remove.type='button';manage.append(remove);
      remove.addEventListener('click',async()=>{
        if(remove.disabled)return;
        if(!confirm(`要刪除「${paperTitle(p)}」嗎？\n試卷會從「我的自組卷」移除，已儲存的作答與錯題紀錄會保留。`))return;
        const uid=currentSession?.user?.id,token=generation;remove.disabled=true;status.textContent='正在移除試卷…';
        try{await request('delete_paper',{session_id:p.id});if(token!==generation||currentSession?.user?.id!==uid)return;
          papers=papers.filter(x=>x.id!==p.id);render();el('cloud-status').textContent='已從「我的自組卷」移除試卷；作答與錯題紀錄已保留。';
          document.dispatchEvent(new CustomEvent('quiz-paper-removed',{detail:{sessionId:p.id}}));
        }catch(e){if(token===generation)status.textContent=e.message;}
        finally{if(token===generation)remove.disabled=false;}
      });
      }
    }
    a.append(body);
    const list=p.generated?el('my-papers'):isSupplement(p)?supplementList:el('cloud-papers');
    list.append(a);
  }
  el('cloud-status').textContent = `進度已從${localContext?'本機測試資料庫':'雲端'}讀取`;
  const visiblePast=hasPastExams&&studentView?pastPaperDisplays(pastPapers).filter(p=>p.grade===pageGrade&&(!subject||subject===p.subject)&&matchesPastScope(p,pageGrade===9?pastScope:practiceScope)):[];
  for(const p of visiblePast){
    const card=node('article',undefined,'paper-card');card.dataset.subject=p.subject;card.dataset.kind='past-exam';
    const classification=paperPracticeScope(p,{past:true});card.dataset.practiceScope=classification;
    const header=node('div',undefined,'paper-card-header'),icon=node('span',undefined,'subject-icon'),symbol=node('i',undefined,'fa-solid fa-leaf');symbol.setAttribute('aria-hidden','true');icon.append(symbol);
    const title=node('div');title.append(node('span','考古題專區','paper-source-label'),node('p',p.subject,'paper-subject'),node('h3',p.displayTitle));header.append(icon,title);card.append(header);
    const body=node('div',undefined,'paper-card-body');body.append(node('p',`${p.edition||''} ${p.range||''}｜${p.examType==='mock'?'模擬練習與歷次成績':'原卷圖文與歷次成績'}`),node('p','單次完整作答達60%，同卷同學期首次達標得1片葉。開放題採自我核對，暫停題不列入完成。'));
    body.prepend(node('p',practiceScopeBadge(classification,{past:true,grade:pageGrade}),'paper-scope-badge'));
    if(p.enabled){const link=node('a','開始／繼續考古題 →','paper-start');link.href='past-exam.html?paper='+encodeURIComponent(p.id);body.append(link);}
    else{body.replaceChildren(node('p',practiceScopeBadge(classification,{past:true,grade:pageGrade}),'paper-scope-badge'),node('p',`${p.edition||''} ${p.range||''}`),node('p','尚未開放作答；既有紀錄已保留。','paper-status'));card.dataset.availability='unopened';}
    card.append(body);el(p.enabled?'past-papers':'past-unopened').append(card);
  }
  const openCount=visiblePast.filter(p=>p.enabled).length,unopenedCount=visiblePast.length-openCount;
  el('past-papers-empty').hidden=openCount>0;el('past-papers-empty').textContent=pastCatalogError?'暫時無法讀取考古題，請按「更新雲端進度」重試。':'目前沒有符合篩選條件的考古題。';el('past-papers-count').textContent=openCount+'卷';el('past-unopened-count').textContent=unopenedCount+'卷';el('past-unopened-section').hidden=unopenedCount===0;
  renderContinue();
  for(const box of [el('cloud-papers'),el('my-papers'),el('past-papers'),el('past-unopened'),supplementList]){
    const unknown=[...box.children].filter(n=>n.dataset.practiceScope==='unknown');if(!unknown.length)continue;
    const folder=node('details',undefined,'scope-unclassified'),list=node('div',undefined,'papers');folder.append(node('summary',`範圍待核對（${unknown.length}卷）`),node('p','這些卷尚未核定考試範圍，保留原有入口與進度。'));list.append(...unknown);folder.append(list);box.append(folder);
  }
  groupLibraryCards(el('cloud-papers'),shown);
  for(const box of el('cloud-papers').querySelectorAll('.scope-unclassified>.papers'))groupLibraryCards(box,shown);
  if(supplements.length){
    groupLibraryCards(supplementList,supplements,{useTitles:true});
    for(const box of supplementList.querySelectorAll('.scope-unclassified>.papers'))groupLibraryCards(box,supplements,{useTitles:true});
    const folder=node('details',undefined,'scope-unclassified supplementary-papers');
    folder.append(node('summary',`補充練習卷（${supplements.length}卷）`),supplementList);
    el('cloud-papers').append(folder);
  }
  decorateSubjectCards(el('cloud-library'));
  focusOwnPaper();
}
function clearPastPapers(){el('past-papers').replaceChildren();el('past-unopened').replaceChildren();el('past-unopened-section').hidden=true;el('past-unopened-count').textContent='0卷';el('past-papers-count').textContent='0卷';el('past-papers-empty').hidden=false;}
function renderContinue(){
 continueBox.replaceChildren();
 const unfinished=papers.filter(p=>p.catalog?.volume?.startsWith(String(pageGrade))&&p.answered>0&&p.answered<p.total);
 // No last-answer timestamp in the existing payload; never label this as the last practiced paper.
 if(unfinished.length){
  continueBox.append(node('h2','接著完成練習'),node('p','個人練習卷的進度在這裡，選一份接著練。','home-continue-hint'));
  const list=node('div',undefined,'home-continue-list'),more=node('details',undefined,'home-continue-more');
  if(unfinished.length>2)more.append(node('summary',`查看其他未完成練習（${unfinished.length-2}）`));
  unfinished.forEach((p,i)=>{const row=node('div',undefined,'home-continue-row'),text=node('div'),a=node('a','接著練 →','paper-start');row.dataset.subject=p.catalog?.subject||'';a.href=paperUrl(p.id,localContext);const title=node('strong',(p.catalog?.subject||'')+'・'+(paperRange(p)||p.title));title.prepend(subjectMark(p.catalog?.subject));text.append(title,node('span',`${p.total} 題・已作答 ${p.answered}／${p.total} 題`));row.append(text,a);(i<2?list:more).append(row);});
  continueBox.append(list);if(unfinished.length>2)continueBox.append(more);
 }
 continueBox.hidden=!unfinished.length;applyView();
}
function showLock(message){
 el('cloud-library').hidden=true;el('cloud-lock').hidden=false;
 el('cloud-lock').querySelector('h2').textContent='僅限名冊中的學生使用';
 const notes=el('cloud-lock').querySelectorAll('p');notes[0].textContent=message;notes[1].textContent='請使用115學年度三、四、六、九年級名冊中的學生 Google 帳號登入。';
}
async function load({refreshComposer=true,refreshWrong=true}={}) {
  if (!currentSession?.user || busy) return;
  const token = generation; busy = true; el('refresh-library').disabled = true; el('cloud-status').textContent = '正在讀取雲端進度…';
  try {
    const data = await request('library_sessions');
    if (token !== generation) return;
    if(data.role!=='student')throw Object.assign(new Error('考前練功坊僅限名冊中的學生帳號使用。'),{code:'student_required'});
    const redirect = quizStudentRedirect(data, location.pathname);
    if (redirect) { location.replace(redirect); return; }
    pastPapers=[];pastCatalogError=false;
    if(readPastCatalog){try{pastPapers=await readPastCatalog();}catch{pastCatalogError=true;}if(token!==generation)return;}
    el('grade-filter-label').hidden=true;
    el('cloud-lock').hidden=true;el('cloud-library').hidden=false;
    papers = data.sessions;
    if(!localContext)provideNavIdentity({userId:currentSession.user.id,email:currentSession.user.email,row:data.identity});
    studentView=data.role==='student';
    el('cloud-identity').textContent = localContext ? `本機合成學生 ${localContext.student}｜進度存於本機測試資料庫，尚未同步雲端` : data.role === 'teacher' ? '教師試答｜可切換年級檢視' : '學生練習｜進度已從雲端讀取';
    if(refreshComposer)composer?.ready({student:studentView});
    render();
    // Saving a paper updates the cards, while the current wrong-answer explanation stays open.
    if(refreshWrong){wrongQuestions.ready();if(activeView==='wrong')wrongQuestions.activate(true);}
  } catch (e) { if (token === generation) {studentView=false;papers=[];composer.reset();wrongQuestions.reset();el('cloud-papers').replaceChildren();el('my-papers').replaceChildren();clearPastPapers();continueBox.replaceChildren();continueBox.hidden=true;el('cloud-identity').textContent='尚未取得學生使用資格';showLock(['student_required','roster_required','login_required','server_busy'].includes(e.code)?e.message:'暫時無法確認學生資格，請稍後重新整理。');} }
  finally { if (token === generation) { busy = false; el('refresh-library').disabled = false;if(reloadAfter){reloadAfter=false;setTimeout(()=>load({refreshComposer:false,refreshWrong:false}),0);} } }
}
el('grade-filter').addEventListener('change', () => location.assign(quizLibraryPath(el('grade-filter').value)));
el('subject-filter').addEventListener('change', render);
el('refresh-library').addEventListener('click', () => load({refreshComposer:false}));
if (localContext) {
  const localInfo = await fetch('/__quiz-local').then(r=>r.json());
  if (!localInfo.pool) throw new Error('本機題庫服務尚未啟動。');
  currentSession = localContext.session;
  document.querySelector('.library-description').textContent='各科期中練習：自己選範圍與難度組卷，核對答案與解析。此處使用合成身分與本機測試資料庫。';
  document.querySelector('.library-parent').href='quiz-library.html?local=1&student='+localContext.student;
  el('refresh-library').textContent='更新本機進度';
  el('cloud-lock').hidden=true;el('cloud-library').hidden=false;
  await load();
} else {
function handleSession(session, {force=false}={}) {
  const same = (session?.user?.id || null) === (currentSession?.user?.id || null);
  currentSession = session;
  if (same&&!force) {if(!session?.user){el('cloud-identity').textContent='尚未登入・僅限名冊中的學生使用';showLock('請使用名冊中的學生帳號登入後開始練習。');}return;}
  el('cloud-identity').textContent=session?.user?'正在確認學生資格…':'尚未登入・僅限名冊中的學生使用';
  showLock(session?.user?'正在確認學生資格，請稍候…':'請使用名冊中的學生帳號登入後開始練習。');
  reloadAfter=false;focusPaperId=null;
  generation++; busy = false; papers = []; pastPapers=[];pastCatalogError=false;el('cloud-papers').replaceChildren(); el('cloud-status').textContent = '';
  practiceScope=pageGrade===9?'third':'after';pastScope='all';reviewScope=null;
  studentView=false;el('my-papers').replaceChildren();clearPastPapers();ownSection.hidden=true;ownSection.dataset.enabled='false';continueBox.hidden=true;continueBox.replaceChildren();activeView=same?activeView:viewFromHash();el('subject-filter').value='';applyView();
  wrongQuestions.reset();
  composer?.reset();
  composer.setPracticeScope(practiceScope);
  el('grade-filter-label').hidden = true;
  if (session?.user) setTimeout(load, 0);
}
onTestIdentityChange(({userId}) => {
  if (currentSession?.user?.id===userId) handleSession(currentSession,{force:true});
});
initNavbarAuth({onSessionResolved:handleSession});
}
