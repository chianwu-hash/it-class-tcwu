import {explanationReferenceContent} from './quiz-explanation-references.mjs';
import {imageChoicePresentation} from './quiz-image-choices.mjs';
import {appendSingleChoiceOptions} from './quiz-choice.mjs';
import {choiceQuestionPresentation,choiceAnswerLabel} from './quiz-choice-conversion.mjs';
import {renderFieldsChoices} from './quiz-fields.mjs';
import {booleanChoicePresentation} from './quiz-boolean-choice.mjs';
import {afterGardenReward} from './garden-unlock-notice.mjs?v=20261102-grade9-release';
import { renderContent as renderQuizContent } from './quiz-render.mjs?v=20261029-load-batch1';
import { mergeQuizSnapshot } from './quiz-state.mjs';
import {createQuestionReport,mountQuestionReport} from './quiz-question-reports.mjs';
import {createQuizStudy,studySourceLabel} from './quiz-study.mjs';
import {renderExplanation,review8ExplanationLayout,review8ChoiceHint} from './quiz-explanation-render.mjs';
import {renderFieldsInputs,fieldsResponseError,fieldsResponseSummary,fieldsAnswerSummary,fieldsAreSingleChoice,fieldsPromptPresentation} from './quiz-fields.mjs';
import {readingPresentation} from './quiz-reading-presentation.mjs';
import {readingWorkbenchSupported} from './quiz-reading-workbench.mjs';
import {choiceReviewModel,decorateFieldReviewOption} from './quiz-review-choices.mjs';
import {renderOpenInputs,renderOpenReview,openResponseError,renderOpenSavedSketches} from './quiz-open-response.mjs';
import {wordMeaningReview} from './quiz-word-meaning-review.mjs';
import {mountShortAnswerInput} from './quiz-short-answer.mjs';
import {fractionColorsPlan,readFractionColors} from './quiz-fraction-colors.mjs';
import {fractionComparisonPlan,readFractionComparison} from './quiz-fraction-comparison.mjs';
import {fractionShadingPlan,fractionBarPlan,fractionRectPlan,readFractionShading} from './quiz-fraction-shading.mjs';

import {quizFeedbackMotion} from './quiz-feedback-motion.mjs?v=20261107-partner-motion';

import {celebrateQuizLeaf,quizReadingWarning,stopQuizLeafCelebration} from './quiz-leaf-celebration.mjs';
import {createQuizWorkspace} from './quiz-workspace.mjs?v=20261029-workspace';
// 選用後端模式不接收答案資料，不執行前端評分，不呼叫舊進度儲存。
export function initServerQuiz({ selectors, server }) {
  if (!server?.request || !server?.sessionId) throw new Error('缺少測驗場次或後端連線。');
  const el = key => typeof selectors?.[key] === 'string' ? document.getElementById(selectors[key]) : selectors?.[key];
  const root = el('container'), lock = el('lock'), content = el('content');
  const workspace = createQuizWorkspace(root,{scratchpaper:true});
  let mediaScope=null,mediaView=null,contentCache=new Map(),contentUses=new Map();
  const renderContent = (target, c) => {
    const serialized=JSON.stringify(c),index=contentUses.get(serialized)||0;contentUses.set(serialized,index+1);
    const key=serialized+'#'+index,previous=contentCache.get(key);
    // 原位表格已插入當次作答控制項，重繪須重新產生原表格，避免搬回舊欄位。
    if(previous&&!previous.querySelector('.quiz-answer-paired-field')){target.append(previous);return previous;}
    const box=renderQuizContent(target, {
    ...c,
    text: c?.text?.trim() === '書商未提供這一題的詳細解析。'
      ? '這一題目前沒有詳細解析，可以先核對正確答案。' : c?.text,
    media: (c?.media || []).map(media => ({ ...media,
      alt: media.alt === '書商原圖' ? '圖片'
        : media.alt === '書商原版聽力音檔' ? '聽力音檔' : media.alt,
    })),
  }, { imageLoading: 'eager',mediaScope,deferMedia:showFullReview });
    contentCache.set(key,box);return box;
  };
  let userId = null, generation = 0, state = null, cursor = 0, pending = null, selected = '', busy = false, loadError = '', showFullReview = false;
  const study=createQuizStudy({root,kind:'normal',getSnapshot:()=>state,resolvePage:url=>server.request.resolveStudyPage?.(url,{kind:'normal',attempt_id:state?.attempt_id,version_id:state?.version_id})??Promise.reject(Error('課本暫時無法載入。'))});
  const reportForms=new Map();
  const openNotes=new Map();
  function report(q){
    const key=state.attempt_id+':'+q.id,g=generation;
    if(!reportForms.has(key))reportForms.set(key,createQuestionReport({request:server.request,
      context:{source:'quiz',attempt_id:state.attempt_id,question_id:q.id},options:q.options,
      valid:()=>g===generation&&Boolean(userId)}));
    return reportForms.get(key);
  }
  let feedbackAnimation = null;
  let seenQuestion=null;
  // 依鼓勵原則撰寫的原創短句，不是阿德勒名言，也不推測孩子是否努力或用了哪個方法。
  const encouragement = {
    correct: [
      '你想怎麼說明自己的答案？用自己的話試試看。',
      '看看解析，找找和你的想法相同的地方。',
      '這一題完成了。你想帶走哪一個解題線索？',
      '你可以自己決定：先核對想法，或準備挑戰下一題。',
      '想一想：下次遇到相似的題目，你會怎麼開始？'
    ],
    incorrect: [
      '先看看解析，你想從哪一步重新想一想？',
      '這次答案不同。我們一起從解析找一個新線索。',
      '可以慢慢來，先找解析裡一個看得懂的地方。',
      '一題的結果不代表全部。你可以選一個步驟再想想。',
      '你願意試試另一種想法嗎？解析可以陪你找方向。'
    ]
  };
  const make = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
  const button = (text, fn, cls = '') => { const b = make('button', text, cls); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const answered = q => Object.hasOwn(state?.responses || {}, q.id);
  const completed = q => answered(q) && (q.type!=='open'||state.open_responses?.[q.id]?.status==='self_checked');
  const firstUnanswered = () => state.document.questions.findIndex(q => !completed(q));
  function stopAudio() { root.querySelectorAll('audio').forEach(a => a.pause()); }
  // The workspace moves this status into its dock, after the question; a report form may hold another one.
  function say(text, error = false) { const n = root.querySelector('.quiz-workspace-status [role="status"]') || root.querySelector('[role="status"]'); if (n) { n.textContent = text; n.dataset.error = String(error); } }
  function renderReview(article, q) {
    const review = state.reviews.find(r => r.question_id === q.id);
    if (!review) { article.append(make('p', '已儲存；正解與解析會在符合本場次揭答條件後顯示。', 'notice')); return; }
    const colors=fractionColorsPlan(q);
    const fraction=fractionComparisonPlan(q);
    const shading=fractionShadingPlan(q)||fractionBarPlan(q)||fractionRectPlan(q);
    if(colors||fraction||shading){
      let response;
      try{response=JSON.parse(state.responses[q.id]);}catch{}
      const selected=colors?readFractionColors(colors,response):fraction?readFractionComparison(fraction,response):readFractionShading(shading,response);
      if(!selected?.size||(colors&&selected.size!==colors.regions.length)){article.append(make('p','原作答的塗色與格數無法配對，請回報這題。','notice'));return;}
    }
    if(q.type==='open'){
      const box=renderOpenReview(article,q,review,{raw:state.responses[q.id],busy:busy||state.status==='closed',pending:Boolean(pending),draftNote:pending?.self_note??openNotes.get(q.id)??'',onNoteChange:value=>openNotes.set(q.id,value),onSelfCheck:selfCheck,renderContent});
      if(wordMeaningReview(q,review.answer))return;
      const explanation=make('section',undefined,'quiz-explanation-copy'),studentExplanation=study.explanation(q.id);
      if(studentExplanation?.origin==='ai'){explanation.classList.add('quiz-explanation-ai');explanation.append(make('strong','AI 解析','quiz-explanation-caption'));}
      if(studentExplanation){
        renderExplanation(explanation,studentExplanation.text,q);
        if(review.explanation?.media?.length)renderContent(explanation,{text:'',media:review.explanation.media});
      }else renderContent(explanation,explanationReferenceContent(q,review.explanation));
      if(studentExplanation)explanation.append(make('p',studySourceLabel(studentExplanation.origin),'helper'));
      box.append(explanation);return;
    }
    const box = make('div', undefined, 'answer-preview');
    box.dataset.correct = String(review.correct);
    box.tabIndex = -1;
    const intro = make('div', undefined, 'feedback-intro');
    const character = make('div', undefined, 'feedback-character'); character.setAttribute('aria-hidden', 'true');
    const index = Math.max(0, state.document.questions.findIndex(item => item.id === q.id));
    // 同一題的套別固定；前五套加新增五套共十套，不因回看、重整或對錯而改變。
    const variant = quizFeedbackMotion.order[index % quizFeedbackMotion.order.length];
    let actor = null;
    box.dataset.motionVariant = variant || 'original';
    if (variant) {
      actor = quizFeedbackMotion.create({ variant, result: review.correct ? 'correct' : 'incorrect' });
      if (['painter', 'chef', 'reader', 'xylo', 'builder'].includes(variant)) actor.classList.add('qfm-second');
      character.classList.add('qfm-character'); character.append(actor);
    } else {
      const face = document.querySelector('.quiz-mascot svg');
      if (face) character.append(face.cloneNode(true));
      else character.append(make('span', review.correct ? '✓' : '♡', 'feedback-symbol'));
      character.append(make('span', '', 'feedback-spark spark-one'), make('span', '', 'feedback-spark spark-two'), make('span', '', 'feedback-spark spark-three'));
    }
    const message = make('div', undefined, 'feedback-message');
    message.append(make('strong', q.work?(review.correct?'答案欄答對了 ✓':'答案欄還沒全對，一起核對解法。'):(review.correct ? '這題答對了 ✓' : '這題還沒答對，一起看看解題想法。')));
    if(fraction)message.append(make('p','你的塗色及比較符號已保存。'));
    else if(shading)message.append(make('p','你的塗色已保存。'));
    else if(q.work)message.append(make('p','計算過程已保存，請對照參考解法核對；系統只判分答案欄。'));
    const phrases = review.correct ? encouragement.correct : encouragement.incorrect;
    message.append(make('p', phrases[Math.max(0, index) % phrases.length], 'feedback-encouragement'));
    intro.append(character, message); box.append(intro);
    const animate = !showFullReview && feedbackAnimation === q.id;
    if (animate) { box.classList.add('feedback-fresh'); feedbackAnimation = null; }
    const answerSummary=make('p',undefined,'quiz-answer-summary');
    if(q.type==='single')answerSummary.append(make('span','正確選項：'),make('strong',choiceAnswerLabel(q,review.answer.option_id),'quiz-answer-value'));
    else if(shading&&q.fields.length>1)answerSummary.textContent='請分別核對塗色格數和填入的答案。';
    else if(shading)answerSummary.textContent='請在原圖下方核對塗色格數。';
    else answerSummary.textContent=q.type==='fields'?'各小題已在原作答欄旁標示核對結果；本題仍按整組計分。':`可接受答案：${review.answer.accepted.join('、')}`;
    const answerRow=make('div',undefined,'quiz-answer-row');answerRow.append(answerSummary);box.append(answerRow);
    const studentExplanation=study.explanation(q.id);
    const explanation=make('section',undefined,'quiz-explanation-copy');
    if(studentExplanation?.origin==='ai'){explanation.classList.add('quiz-explanation-ai');explanation.append(make('strong','AI 解析','quiz-explanation-caption'));}
    const inline=review8ExplanationLayout(q,review.explanation,studentExplanation);
    // The publisher text omits image runs. Keep the exact layout only after
    // reveal and only when it matches the approved study copy.
    const sameLayout = /^g9(?:pub)?_[a-f0-9]{40}$/.test(q.id) && studentExplanation?.origin==='publisher' &&
      review.explanation?.layout?.length && review.explanation?.media?.length &&
      review.explanation.text?.trim() === studentExplanation.text?.trim();
    if(sameLayout){
      renderContent(explanation,review.explanation);
    }else if(inline){
      renderContent(explanation,inline.content);
      explanation.append(make('p',inline.reading,'helper'));
    }else if(studentExplanation){
      renderExplanation(explanation,studentExplanation.text,q);
      if(review.explanation?.media?.length)renderContent(explanation,{text:'',media:review.explanation.media});
    }
    else renderContent(explanation,explanationReferenceContent(q,review.explanation));
    if(studentExplanation)explanation.append(make('p',studySourceLabel(studentExplanation.origin),'helper'));
    box.append(explanation);
    article.append(box);
    if (animate && actor) quizFeedbackMotion.play(actor);
  }
  function render() {
    study.refresh();
    const view=state&&`${generation}:${state.attempt_id}:${state.version_id}:${showFullReview?'all':state.document.questions[Math.min(cursor,state.document.questions.length-1)]?.id}`;
    const changed=view!==mediaView;
    if(changed){stopAudio();mediaScope?.dispose();contentCache.clear();mediaView=view;
      mediaScope=state?server.request.createMediaScope?.({user_id:userId,session_id:server.sessionId,attempt_id:state.attempt_id,version_id:state.version_id,generation,view}):null;
      if (mediaScope) mediaScope.science = state.document.catalog?.subject === '自然' ||
        (!state.document.catalog?.subject && state.document.title?.includes('自然'));
    }
    contentUses.clear();
    root.querySelectorAll('.quiz-open-inputs,.quiz-fields').forEach(group=>group.sketchEditors?.forEach(editor=>editor.destroy()));
    workspace.reset();
    root.querySelectorAll('.qfm-actor').forEach(quizFeedbackMotion.stop); root.replaceChildren();
    const status = make('p', ''); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); root.append(status);
    if (!userId) return;
    if (!state) {
      say(loadError || '正在確認場次與作答紀錄…', Boolean(loadError));
      if (loadError) root.append(button('重新加入', () => load('join')));
      return;
    }
    const questions = state.document.questions.map(choiceQuestionPresentation);
    const count = questions.filter(completed).length;
    const heading = make('div', undefined, 'quiz-heading');
    heading.append(make('h2', state.document.title), make('p', `已作答 ${count} / ${questions.length} 題`, 'progress-label'));
    const progress = make('progress'); progress.max = questions.length; progress.value = count; progress.setAttribute('aria-label', '測驗作答進度');
    heading.append(progress); root.append(heading);
    if(state.leaf?.learning){const effort=state.leaf.learning,notice=make('p',`本學期完成${effort.count}道不同題・${effort.leaves}片延伸葉・下一片${effort.remainder}/10`,'learning-credit-state quiz-leaf-state');notice.setAttribute('role','status');root.append(notice);}
    if(state.complete&&state.leaf?.reason!=='not_eligible'){
     const hasOpen=questions.some(q=>q.type==='open');
     const messages={short_paper:hasOpen?'本卷可自動判分的題目少於10題，不計正確率葉片；開放作答與自評仍會保存。':'這份少於10題，不計葉片。',accuracy:hasOpen?'開放作答不列入正確率。可自動判分題滿10題、正確率達60%，可長出1片葉子。':'完成至少10題、正確率達60%，可長出1片葉子。先核對這次的解析，再繼續練習。',timing_unverified:'作答紀錄已保留；本次閱讀時間紀錄不完整，不追溯計葉。',same_content_already_earned:'這組題目已領過葉片，複習不重複計葉。'};
     if(state.leaf?.earned){
      const notice=make('p',undefined,'quiz-leaf-state');notice.append(make('span','🌿 努力樹已長出1片葉子！'));
      const grade=location.pathname.match(/^\/grade([3469])\/115-1\//)?.[1];
      if(grade){const link=make('a','查看努力樹 →','quiz-tree-link');link.href=`/my-tree.html?course=grade${grade}-115-1`;notice.append(link);}
      root.append(notice);
     }
     else if(messages[state.leaf?.reason])root.append(make('p',messages[state.leaf.reason],'quiz-leaf-state'));
    }
    root.classList.toggle('is-review', state.complete && showFullReview);
    if (state.status === 'closed') root.append(make('p', '老師已結束本場次。已儲存紀錄仍可查看。', 'notice'));
    if (state.complete && showFullReview) {
      root.append(make('p', '你已完成整份測驗，可以依自己的步調回看題目與解析。', 'notice'));
      root.append(button('回看最後一題', () => { showFullReview = false; cursor = questions.length - 1; render(); }, 'secondary'));
      for (const [index, q] of questions.entries()) {
        const article = make('article', undefined, 'question'); article.dataset.questionId = q.id;
        article.append(make('h3', `第 ${index + 1} 題 / ${questions.length} 題`));
        renderContent(article, q.material); if(!readingWorkbenchSupported(q,readingPresentation(q)))renderContent(article, fieldsPromptPresentation(q,{showGroupingBoard:Boolean(state.responses[q.id])}));
        article.append(make('p', `你的答案：${['fields','open'].includes(q.type) ? fieldsResponseSummary(q,state.responses[q.id]) : q.type === 'single' ? choiceAnswerLabel(q,state.responses[q.id]) : state.responses[q.id]}`));
        if(q.type==='fields')renderFieldsChoices(article,q,{renderContent,raw:state.responses[q.id],review:state.reviews.find(r=>r.question_id===q.id)});
        if(q.type==='open')renderOpenSavedSketches(article,q,state.responses[q.id],{renderContent});
        if (q.type === 'single') {
          const picture=imageChoicePresentation(q),display=booleanChoicePresentation(q.options),review=state.reviews.find(r=>r.question_id===q.id),feedback=choiceReviewModel({kind:'single',choices:q.options,value:state.responses[q.id],official:review?.answer?.option_id,correct:review?.correct,revealed:Boolean(review)});
          if(feedback)article.classList.add('quiz-choice-review');
          if(picture){const host=make('div');appendSingleChoiceOptions(host,{name:`review-${q.id}`,options:q.options.map(o=>({...o,value:o.id})),selected:state.responses[q.id],locked:true,renderBody:(body,o)=>renderContent(body,o.content),imagePresentation:picture,result:review?{chosen:state.responses[q.id],correct:review.answer.option_id,chosenCorrect:review.correct}:null});article.append(host);}
          else q.options.forEach((o,i)=>{const row=make('div',undefined,'preview-option');row.append(make('strong',(display?.[i].badge??String.fromCharCode(65+i))+' '));if(display)row.append(make('span',display[i].text));else renderContent(row,o.content);decorateFieldReviewOption(row,feedback?.options[i]);article.append(row);});
        }
        renderReview(article, q); mountQuestionReport(article,report(q));root.append(article);
      }
      return;
    }
    if (state.complete) root.append(make('p', '所有答案已儲存。先確認這一題的結果，再查看整份作答與解析。', 'notice'));
    cursor = Math.min(cursor, questions.length - 1);
    const q = questions[cursor], saved = answered(q);
    if(!saved&&state.status==='open'&&seenQuestion!==q.id){seenQuestion=q.id;const g=generation;server.request('view_question',{session_id:server.sessionId,question_id:q.id}).catch(e=>{if(g!==generation)return;if(e.code==='question_order')void resyncOrder();else seenQuestion=null;});}
    const review = state.reviews.find(r => r.question_id === q.id);
    const article = make('article', undefined, 'question'); article.dataset.questionId = q.id;
    article.append(make('h3', `第 ${cursor + 1} 題 / ${questions.length} 題`));
    if (q.material.text || q.material.media.length) {
      const material = make('section', undefined, 'material'); material.append(make('h4', '共用材料')); renderContent(material, q.material); article.append(material);
    }
    const readingLayout=readingPresentation(q);
    if(readingWorkbenchSupported(q,readingLayout)){}
    else if(readingLayout&&!readingLayout.standalone){const promptHost=make('section',undefined,'quiz-question-prompt');promptHost.tabIndex=0;promptHost.setAttribute('aria-label','閱讀文章與補充說明');promptHost.append(make('h4','閱讀文章'),make('p','文章可向下捲動；各小題與選項在作答區。','helper'));renderContent(promptHost,fieldsPromptPresentation(q));article.append(promptHost);}
    else renderContent(article, fieldsPromptPresentation(q,{showGroupingBoard:true}));
    const choiceHint=review8ChoiceHint(q);
    if(choiceHint)article.append(make('p',choiceHint,'helper'));
    const inputs = make('fieldset');
    // 鎖住作答控制項，保留已作答選項內圖片的燈箱操作。
    const choicesLocked = saved || Boolean(pending) || busy || state.status === 'closed';
    inputs.dataset.locked = String(choicesLocked);
    inputs.className = 'quiz-choices';
    // 長文、表格或複雜圖文選項使用整列，避免四格擠壓閱讀空間。
    inputs.classList.toggle('long-options', q.type !== 'single' || q.options.some(o => o.content.text.length > 34 || o.content.layout?.some(p => p.type === 'table') || o.content.media.length > 1));
    const legend = make('legend', q.type==='fields'&&saved?(review?'逐小題核對作答':'已儲存的作答'):q.type === 'single'||fieldsAreSingleChoice(q) ? '選擇一個答案' : '填入你的答案'); inputs.append(legend);
    if (q.type === 'single') {
      appendSingleChoiceOptions(inputs, {
        imagePresentation:imageChoicePresentation(q),
        name:`q-${q.id}`, options:q.options.map(o=>({...o,value:o.id})),
        selected:saved?state.responses[q.id]:pending?.response??selected, locked:choicesLocked,
        onSelect:value=>{selected=value;}, renderBody:(body,o)=>renderContent(body,o.content),
        result:saved&&review?{chosen:state.responses[q.id],correct:review.answer.option_id}:null
      });
    } else if(q.type==='open'){
      renderOpenInputs(inputs,q,{raw:saved?state.responses[q.id]:pending?.response??selected,locked:choicesLocked,onChange:value=>{selected=value},renderContent});
    } else if(q.type==='fields'){
      const chinese=root.dataset.subject==='國語';
      renderFieldsInputs(inputs,q,{raw:saved?state.responses[q.id]:pending?.response??selected,locked:choicesLocked,saved,onChange:value=>{selected=value},renderContent,textInputAids:{bopomofo:chinese,punctuation:chinese},review:saved?review:null});
    } else {
      const input = make('textarea'); input.setAttribute('aria-label', '簡答內容'); input.maxLength = 2000;
      input.disabled = choicesLocked;
      input.value = saved ? state.responses[q.id] : pending?.response ?? selected;
      mountShortAnswerInput(input,q);
      input.addEventListener('input', () => { selected = input.value; }); inputs.append(input);
    }
    article.append(inputs);
    if(inputs.querySelector('.quiz-reading-fields')&&!readingLayout?.standalone)article.classList.add('quiz-reading-group');
    const actions = make('div', undefined, 'toolbar quiz-actions');
    if (saved) renderReview(article, q);
    else if (state.status === 'open') {
      const submitButton = button(busy ? '正在儲存…' : pending ? '以相同答案重試儲存' : '送出答案', submit, 'quiz-primary'); submitButton.disabled = busy; submitButton.id = 'server-submit'; actions.append(submitButton);
    }
    if (cursor > 0 && !pending) actions.append(button('回看前一題', () => { cursor--; selected = ''; render(); }, 'secondary'));
    if(saved&&pending?.action==='self_check'&&!busy)actions.append(button('重試儲存自評',()=>selfCheck(),'quiz-primary'));
    if (completed(q) && cursor < questions.length - 1) actions.append(button('下一題', () => { cursor++; selected = ''; render(); if(root.classList.contains('quiz-workspace-active'))root.querySelector('.quiz-reading-panel')?.focus({preventScroll:true});else root.querySelector('.question')?.scrollIntoView({ block: 'start' }); }, 'quiz-primary'));
    if (state.complete && cursor === questions.length - 1) actions.append(button('查看整份作答與解析', () => { showFullReview = true; render(); }, 'quiz-primary'));
    actions.append(button('更新儲存狀態', () => load('resume', true), 'secondary quiz-refresh')); article.append(actions); root.append(article);
    workspace.apply({article, saved, complete:state.complete, closed:state.status==='closed',forceLongForm:['fields','open'].includes(q.type)&&!fieldsAreSingleChoice(q),scratchpadKey:JSON.stringify([userId,state.attempt_id,state.version_id,q.id]),scratchpadLabel:'第'+(cursor+1)+'題・計算紙'});
    mountQuestionReport(article.querySelector('.quiz-reading-panel')||article,report(q));
    if (pending) say('這次答案的儲存狀態尚未確認，請以相同答案重試或更新狀態。', true);
  }
  async function load(action, preserveCursor = false) {
    if (busy || !userId) return;
    const token = generation; busy = true; say('正在讀取儲存紀錄…');
    try {
      const next = await server.request(action, { session_id: server.sessionId });
      if (generation !== token) return;
      state = next; loadError = ''; busy = false;
      if (pending && (pending.action==='self_check'?state.open_responses?.[pending.question_id]?.status==='self_checked':Object.hasOwn(state.responses, pending.question_id))) pending = null;
      const index = firstUnanswered();
      if (!preserveCursor) { cursor = index < 0 ? state.document.questions.length - 1 : index; selected = ''; }
      // Answers are saved strictly in order: never stay on an unanswered question that is not the next one.
      else if (index >= 0 && cursor !== index && !completed(state.document.questions[Math.min(cursor, state.document.questions.length - 1)])) { cursor = index; selected = ''; pending = null; }
      render();
    } catch (e) {
      if (generation === token) { loadError = e.message; if (!state) render(); else say(e.message, true); }
    } finally { if (generation === token) { busy = false; const b = root.querySelector('#server-submit'); if (b) b.disabled = false; } }
  }
  // At most one automatic re-sync per 5 seconds, so a page that still disagrees cannot flood the server.
  let lastResync = 0, holdSubmitUntil = 0;
  async function resyncOrder() {
    if (Date.now() - lastResync < 5000) { holdSubmitUntil = Date.now() + 5000; say('作答進度和雲端不一致，請稍候幾秒再試；仍無法繼續請告訴老師。', true); return false; }
    lastResync = Date.now(); const token = generation;
    await load('resume');
    if (generation === token && state) say('作答進度已和雲端同步，請從這一題繼續。');
    return true;
  }
  async function submit() {
    if (busy || !state || !userId) return;
    if (Date.now() < holdSubmitUntil) return say(`作答進度和雲端不一致，請等 ${Math.ceil((holdSubmitUntil - Date.now()) / 1000)} 秒再試；仍無法繼續請告訴老師。`, true);
    const q = state.document.questions[cursor];
    if (answered(q)) return;
    if (!pending) {
      if (!selected.trim()) return say('請先選擇選項或填入答案。', true);
      if(q.type==='fields'){const error=fieldsResponseError(q,selected);if(error)return say(error,true);}
      if(q.type==='open'){const error=openResponseError(q,selected);if(error)return say(error,true);}
      pending = { question_id: q.id, response: selected, request_id: crypto.randomUUID() };
    }
    const token = generation; busy = true;
    root.querySelectorAll('.quiz-open-inputs,.quiz-fields').forEach(group=>group.sketchEditors?.forEach(editor=>editor.setDisabled(true)));
    root.querySelectorAll('.quiz-choices input,.quiz-choices textarea,.quiz-choices select,.quiz-choices button,.quiz-actions button').forEach(n=>n.disabled=true);
    root.querySelectorAll('.quiz-choices .quiz-circle-coloring').forEach(n=>n.inert=true);
    const saving=root.querySelector('#server-submit');if(saving)saving.textContent='正在儲存…';
    say('正在儲存答案…');
    try {
      const result = await server.request('submit', { session_id: server.sessionId, ...pending, compact: true });
      if (generation !== token) return;
      const next = mergeQuizSnapshot(state, result);
      // 只在送答成功、後端允許揭答後播放；回看、重整與整卷檢視不反覆播放。
      feedbackAnimation = q.type!=='open'&&next.reviews.some(r => r.question_id === q.id) ? q.id : null;
      state = next; pending = null; busy = false; render(); say('答案已儲存。');
      if(next.leaf?.learning?.earned_now){celebrateQuizLeaf({leaves:next.leaf.learning.earned_now,kind:'learning'});afterGardenReward();}
      if(next.leaf?.credit_added_now || next.leaf?.earned_now){celebrateQuizLeaf({leaves:next.leaf.awarded_leaf_count??1});afterGardenReward();}
      const fieldReview=q.type==='fields'?(root.querySelector('.quiz-field[data-field-review=incorrect]')||root.querySelector('.quiz-field[data-field-review=paired]')||root.querySelector('.quiz-field[data-field-review=reference]')):null;
      if(fieldReview){const imageReview=fieldReview.dataset.imageReviewTarget&&root.ownerDocument.getElementById(fieldReview.dataset.imageReviewTarget),target=imageReview&&root.contains(imageReview)?imageReview:fieldReview;target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});}
      else{
        root.querySelector('.answer-preview')?.focus({preventScroll:true});
        if(root.classList.contains('quiz-workspace-active')&&!root.classList.contains('workspace-desktop'))root.querySelector('.answer-preview')?.scrollIntoView({block:'start',behavior:'instant'});
      }
    } catch (e) { if (generation === token) { busy = false;
      if(e.code==='quiz_snapshot_mismatch'){await load('resume',true);return;}
      // The server's next question differs from this page (another tab/device or a lost response):
      // drop the unsaved attempt for this question and jump to the cloud's next question.
      if(e.code==='question_order'){pending=null;if(await resyncOrder())return;}
      if(e.code==='answer_too_fast'){pending=null;quizReadingWarning();} render(); say(e.message, true); } }
    finally { if (generation === token) { busy = false; const b = root.querySelector('#server-submit'); if (b) b.disabled = false; } }
  }
  async function selfCheck(rating,note='') {
    if(busy||!state||!userId)return;
    const q=state.document.questions[cursor];
    if(q.type!=='open'||!answered(q)||completed(q)||state.status!=='open')return;
    if(!pending){
      if(!['understood','practice'].includes(rating)||typeof note!=='string'||note.length>250)return say('請選擇自評結果，想法最多250字。',true);
      pending={action:'self_check',question_id:q.id,self_rating:rating,self_note:note,request_id:crypto.randomUUID()};
    }
    if(pending.action!=='self_check'||pending.question_id!==q.id)return;
    const token=generation;busy=true;render();say('正在儲存自評…');
    try{
      const {action,...data}=pending;
      const result=await server.request(action,{session_id:server.sessionId,...data,compact:true});
      if(generation!==token)return;
      state=mergeQuizSnapshot(state,result);pending=null;openNotes.delete(q.id);busy=false;render();say('自評已儲存。');
      if(state.leaf?.credit_added_now||state.leaf?.earned_now){celebrateQuizLeaf({leaves:state.leaf.awarded_leaf_count??1});afterGardenReward();}
    }catch(e){if(generation===token){busy=false;if(e.code==='quiz_snapshot_mismatch'){await load('resume',true);return;}if(e.code==='question_order'){pending=null;if(await resyncOrder())return;}render();say(e.message,true);}}
    finally{if(generation===token)busy=false;}
  }
  async function handleAuthChange(session) {
    const id = session?.user?.id || null;
    if (id === userId) return;
    stopQuizLeafCelebration();
    study.clear();
    workspace.reset({forget:true});
    generation++; reportForms.clear();openNotes.clear();userId = id; busy = false; state = null; selected = ''; pending = null; loadError = ''; cursor = 0; showFullReview = false; feedbackAnimation = null;seenQuestion=null;
    if (lock) { lock.hidden = Boolean(id); lock.classList.toggle('hidden', Boolean(id)); }
    if (content) { content.hidden = !id; content.classList.toggle('hidden', !id); }
    render(); if (id) await load('join');
  }
  return { handleAuthChange, render, submit, refresh: () => load('resume', true), destroy: () => { handleAuthChange(null); workspace.destroy(); } };
}
