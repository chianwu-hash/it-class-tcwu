import {grade3MathUnits} from './quiz-paper-display.mjs';
import {difficultyModes,difficultyTarget,difficultyAdjustment} from './quiz-difficulty.mjs';
import {review8Scope,practiceScopeBadge,unitPracticeScope,matchesPracticeScope} from './quiz-practice-scope.mjs';
const make=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
export function localPoolContext(){
 if(!['localhost','127.0.0.1'].includes(location.hostname)||document.querySelector('meta[name="quiz-pool-local"]')?.content!=='1'||new URLSearchParams(location.search).get('local')!=='1')return null;
 const n=Number(new URLSearchParams(location.search).get('student')||1);if(!Number.isInteger(n)||n<1||n>31)throw Error('本機測試身分不符。');return {student:n,session:{user:{id:`demo-student-${n}`}}};
}
export function paperUrl(id,context){return `quiz.html?${context?`local=1&student=${context.student}`:'cloud=1'}&session=${encodeURIComponent(id)}`;}
export function initComposer({request,context}){
 const library=document.getElementById('cloud-library'),shell=make('div'),panel=make('section'),toggle=make('button','＋我要自組卷'),hint=make('span','正在準備可選範圍…');
 shell.id='compose-entry';shell.className='compose-entry';toggle.id='compose-toggle';toggle.type='button';toggle.disabled=true;toggle.setAttribute('aria-controls','quiz-composer');toggle.setAttribute('aria-expanded','false');hint.id='compose-availability';hint.setAttribute('role','status');toggle.setAttribute('aria-describedby',hint.id);shell.append(toggle,hint);
 panel.id='quiz-composer';panel.className='panel';panel.hidden=true;
 panel.innerHTML='<div id="compose-settings"><h2 tabindex="-1">自己選範圍練習</h2><p>選想複習的單元，組好就會儲存。</p><form id="compose-form"><label>科目 <select id="compose-course"></select></label><fieldset id="compose-units"><legend>選擇單元（可複選）</legend></fieldset><div class="compose-options"><label>題數 <select id="compose-count"><option value="5">5題</option><option value="10" selected>10題</option><option value="15">15題</option><option value="20">20題</option></select></label><label>試卷難度 <select id="compose-difficulty"></select></label></div><fieldset class="compose-naming"><legend>挑個喜歡的卷名（也可以交給系統）</legend><div class="compose-options"><label>主題 <select id="compose-work"><option value="">系統隨機</option></select></label><label>角色 <select id="compose-character" disabled><option value="">系統隨機</option></select></label></div><p>不選就隨機命名；選主題後，可以再挑角色。儲存後卷名固定。</p></fieldset><details class="compose-rules"><summary>題目配比與葉片規則</summary><p id="compose-mix"></p><p>完成實際10題以上、正確率達60%，可為努力樹增加1片葉子。5題自組卷與延伸練習合計，每10道不同題長1片延伸葉，答錯也算，同題同學期不重複計；原有10題以上達標葉的規則不變。</p></details><button type="submit">組卷並儲存</button></form></div><p id="compose-status" role="status" aria-live="polite"></p><div id="compose-result"></div>';
 library.prepend(shell);shell.after(panel);
 const grade9Intro=document.body.dataset.grade==='9'?panel.querySelector('#compose-settings > p'):null;
 const el=id=>panel.querySelector('#'+id),form=el('compose-form'),courseSelect=el('compose-course'),difficulty=el('compose-difficulty'),work=el('compose-work'),character=el('compose-character'),status=el('compose-status'),result=el('compose-result'),settings=el('compose-settings');
 for(const [value,m] of Object.entries(difficultyModes))difficulty.append(new Option(m.label,value,value==='medium',value==='medium'));
 let generation=0,busy=false,pending=null,courses=[],people=[],expanded=false,available=false,loading=false,studentEnabled=false,catalogLoaded=false,catalogPromise=null;
 let practiceScope='after';
 const sync=()=>{panel.hidden=!available||!expanded;toggle.disabled=!studentEnabled||busy||loading;toggle.setAttribute('aria-busy',String(loading||busy));toggle.textContent=expanded?'收起組卷設定':'＋我要自組卷';toggle.setAttribute('aria-expanded',String(available&&expanded));};
 toggle.addEventListener('click',async()=>{if(!studentEnabled||busy)return;if(!expanded&&!await ensureCatalog())return;expanded=!expanded;sync();if(expanded)(settings.hidden?status:settings.querySelector('h2')).focus();else toggle.focus();});status.tabIndex=-1;
 function fillUnits(keep=false){
  const old=courseSelect.value,eligible=courses.filter(c=>(c.units||[]).some(u=>matchesPracticeScope(unitPracticeScope(c,u),practiceScope)));
  courseSelect.replaceChildren(...eligible.map(c=>new Option(c.subject+(review8Scope(c)?'・'+practiceScopeBadge(review8Scope(c),{grade:9}):/^115-1-g9-publisher-third-/.test(c.id)?'・三段書商':/^115-1-g9-third-/.test(c.id)?'・三段考古選練':''),c.id)));
  if(eligible.some(c=>c.id===old))courseSelect.value=old;
  const selected=keep&&old===courseSelect.value?new Set([...el('compose-units').querySelectorAll('input:checked')].map(n=>n.value)):new Set(),c=courses.find(c=>c.id===courseSelect.value),box=el('compose-units');
  if(grade9Intro)grade9Intro.textContent=c&&review8Scope(c)
   ?'選擇想複習的章節。單一章節題數較少時，可以多選幾章一起練習。'
   :'依歷年段考範圍與對應書商單元整理，供複習參考。';
  box.replaceChildren(make('legend','選擇單元（可複選）'));let count=0;
  for(const u of c?.units||[]){if(!matchesPracticeScope(unitPracticeScope(c,u),practiceScope))continue;const label=make('label'),input=make('input'),title=u.title||grade3MathUnits[u.id-1]||'單元';input.type='checkbox';input.value=u.id;input.checked=selected.has(String(u.id));label.append(input,make('span',`${review8Scope(c)||/^115-1-g9-publisher-third-/.test(c.id)?title:u.id+'. '+title}（${u.count}題）`));box.append(label);count++;}
  if(!count)box.append(make('p','這個科目在所選範圍尚無已核定單元；可切換「全部」自行選擇。'));
 }
 function setPracticeScope(value){if(busy)return false;practiceScope=['before','after','third','review8b','review8a','all'].includes(value)?value:'after';pending=null;fillUnits(true);result.replaceChildren();settings.hidden=false;status.textContent='';return true;}
 function fillCharacters(keep=false){const old=keep?character.value:'';character.replaceChildren(new Option('系統隨機',''),...people.filter(p=>p.work===work.value).map(p=>new Option(p.character,p.id)));if([...character.options].some(o=>o.value===old))character.value=old;character.disabled=!work.value||busy;}
 courseSelect.addEventListener('change',()=>fillUnits());work.addEventListener('change',()=>fillCharacters());
 const updateMix=()=>{const n=Number(el('compose-count').value),m=difficultyModes[difficulty.value],d=difficultyTarget(difficulty.value,n);el('compose-mix').textContent=`${m.label}；${n}題以${d.easy}題易、${d.medium}題中、${d.hard}題難為目標。${m.rule}組卷後顯示實際配比。`;};
 el('compose-count').addEventListener('change',updateMix);difficulty.addEventListener('change',updateMix);updateMix();
 document.addEventListener('quiz-paper-removed',e=>{const a=result.querySelector('a');if(a&&new URL(a.href).searchParams.get('session')===e.detail.sessionId){pending=null;settings.hidden=false;result.replaceChildren();status.textContent='這份卷已移除，可以重新組一份。';}});
 sync();
 function ready({student=true}={}){studentEnabled=student;if(!student){available=false;hint.textContent='目前為教師試答，自組卷僅限學生帳號使用。';}else if(!catalogLoaded)hint.textContent='想複習哪裡？按「我要自組卷」選擇範圍。';sync();}
 async function ensureCatalog(){if(!studentEnabled)return false;if(catalogLoaded)return available;if(catalogPromise)return catalogPromise;const g=generation;loading=true;hint.textContent='正在讀取可選範圍…';sync();catalogPromise=(async()=>{try{const d=await request('pool_catalog');if(g!==generation)return false;loading=false;catalogLoaded=true;available=Boolean(d.available);panel.dataset.available=String(available);hint.textContent=available?'想複習哪裡？自己挑單元，組好自動儲存。':'目前沒有可自組卷的範圍，可以先選準備好的卷。';sync();if(!available)return false;
  courses=d.courses||[{id:'115-1-hanlin-g3-math',subject:'數學',units:d.units}];fillUnits(true);
  people=d.name_characters||[];const oldWork=work.value;work.replaceChildren(new Option('系統隨機',''),...[...new Set(people.map(p=>p.work))].map(w=>new Option(w,w)));if([...work.options].some(o=>o.value===oldWork))work.value=oldWork;fillCharacters(true);
 return true;}catch{if(g===generation){loading=false;available=false;panel.dataset.available='false';hint.textContent='組卷資料讀取失敗，請再按「我要自組卷」重試。';sync();}return false;}finally{if(g===generation)catalogPromise=null;}})();return catalogPromise;}
 form.addEventListener('input',()=>{pending=null;result.replaceChildren();status.textContent='';});
 form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const units=[...el('compose-units').querySelectorAll('input:checked')].map(n=>Number(n.value)),count=Number(el('compose-count').value);if(!units.length){status.textContent='先勾選至少一個想複習的單元。';return;}
  pending??={kind:'self',count,units,course_id:courseSelect.value,difficulty:difficulty.value,...(work.value?{name_work:work.value}:{}),...(character.value?{name_character:character.value}:{}),request_id:crypto.randomUUID()};const g=generation;busy=true;form.querySelectorAll('button,input,select').forEach(n=>n.disabled=true);sync();status.textContent='正在組卷並儲存…';
  try{const r=await request('compose',pending);if(g!==generation)return;const d=r.distribution;status.textContent=`✓ 已儲存到「我的自組卷」。名稱：${r.display_name}。${difficultyModes[d.difficulty||'medium'].label}。${difficultyAdjustment(d)}共${d.actual}題：易${d.easy}、中${d.medium}、難${d.hard}。${d.actual<count?'所選範圍可用的題目較少，先練這幾題。':''}`;
   const a=make('a',`開始這${d.actual}題 →`);a.className='paper-start';a.href=paperUrl(r.session_id,context);const view=make('button','查看我的自組卷');view.type='button';view.addEventListener('click',()=>{expanded=false;sync();document.dispatchEvent(new CustomEvent('quiz-show-own',{detail:{sessionId:r.session_id}}));});const more=make('button','再組一份新卷');more.type='button';more.addEventListener('click',()=>{pending=null;settings.hidden=false;result.replaceChildren();status.textContent='原卷已保留，可以調整設定，再組一份。';courseSelect.focus();});settings.hidden=true;result.replaceChildren(a,view,more);document.dispatchEvent(new CustomEvent('quiz-paper-saved',{detail:{paper:r.paper}}));status.focus();
  }catch(e){if(g===generation)status.textContent=e.message;}
  finally{if(g===generation){busy=false;form.querySelectorAll('button,input,select').forEach(n=>n.disabled=false);character.disabled=!work.value;sync();}}
 });
 return {ready,ensureCatalog,setPracticeScope,async canExtend(catalog){await ensureCatalog();return !catalogLoaded||courses.some(c=>c.subject===catalog?.subject&&String(c.grade||3)===String(catalog?.volume||'').slice(0,1)&&c.extension_available!==false);},reset(){generation++;catalogLoaded=false;catalogPromise=null;studentEnabled=false;busy=false;pending=null;courses=[];people=[];expanded=false;available=false;loading=false;panel.dataset.available='false';form.reset();courseSelect.replaceChildren();el('compose-units').replaceChildren(make('legend','選擇單元（可複選）'));work.replaceChildren(new Option('系統隨機',''));fillCharacters();settings.hidden=false;updateMix();result.replaceChildren();status.textContent='';hint.textContent='正在準備可選範圍…';sync();},async extend(item){const r=await request('compose',{kind:'extension',count:3,request_id:item.request_id,attempt_id:item.attempt_id,question_id:item.question_id});document.dispatchEvent(new CustomEvent('quiz-paper-saved',{detail:{paper:r.paper}}));return {...r,url:paperUrl(r.session_id,context)};}};
}
