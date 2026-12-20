import {attemptMathLookup} from './quiz-math-display.mjs';
import { createAuthenticatedTransport } from './quiz-transport.mjs?v=20261029-batch4';
import { configureQuizMedia, createMediaScope } from './quiz-media.mjs?v=20261029-load-batch1';
import { testIdentityRevision } from './test-identity-state.mjs?v=20261030-identity-sync';
const errors = {learning_unavailable:'這份卷目前尚未開放重點練習。',learning_incomplete:'先完整完成原卷，就能主動選重點練習。',
  open_answer_required:'請先儲存這題的完整答案，再查看參考並自評。',invalid_self_check:'請選擇自評結果，想法最多250字。',
  report_conflict:'這個回報的內容已變更，請重新開啟題目後回報。',report_rate_limit:'這一小時已送出較多回報，請稍後再試。',
  report_unavailable:'無法核對這次作答與題目，請重新開啟試卷。',report_changed:'其他老師已更新這筆回報，請關閉後重新查看。',
  paper_name_choice_invalid: '這個主題或角色目前無法使用，請更新後重新選擇。',
  paper_name_locked: '試卷由系統自動命名，不能自行修改名稱。',
  self_pool_empty: '這個範圍目前沒有符合所選難度的題目，請選其他單元或難度。',
  course_unavailable: '這個科目目前尚未開放，請選擇自己年級可用的科目。',
  answer_too_fast: '請看清題目和選項再作答。',
  paper_removed: '這份卷已從清單移除，請重新組一份新卷。',
  pool_empty: '這個範圍目前沒有可用的延伸題，可以先回看這題的解析或選其他單元。', extension_unavailable: '這題目前還沒有可用的同重點延伸題。',
  media_freeze_required: '媒體需先完成版本保存。', media_source_denied: '媒體來源未列入允許清單，請確認來源設定。',
  media_invalid: '媒體格式或大小不符，未固定版本。', media_unavailable: '媒體尚未開放或無法載入。',
  revision_changed: '草稿已更新，請重新開啟後再固定版本。', bank_unavailable: '無法開啟這份題庫。',
  login_required: '請先登入學校帳號。', teacher_required: '只有教師可以操作。', student_required: '請使用學生帳號加入。',
  roster_required: '這個帳號不在本場次的班級名冊中，請老師確認。', session_unavailable: '找不到這個場次，請確認加入連結。',
  identity_changed: '測試身分已切換，請等候重新確認年級與進度。',
  wrong_question_unavailable: '目前無法查看這題錯題，請更新紀錄後重試。', invalid_request: '資料格式不符，請更新後重試。',
  attempt_unavailable: '場次已結束或尚未加入，請老師確認。', session_closed: '老師已結束場次，這次答案尚未送出。',
  session_busy: '目前仍有答案正在儲存，請稍候再結束場次。',
  session_full: '本場次的學生名額已滿，請老師確認。', submission_conflict: '這題已有保存紀錄，請更新狀態確認。',
  question_order: '作答進度和雲端不一致，請按「更新儲存狀態」回到下一題未作答的題目。', invalid_response: '請先選擇選項或填入答案（最多 2000 字）。',
  version_unavailable: '找不到這個固定版本。', session_conflict: '同一場次的設定不同，請重新確認。',
};
export const quizError = code => errors[code] || '測驗服務暫時無法完成，請更新狀態或重試。';
// After an overload signal, hold back reads on this page for 30 seconds so a whole class
// refreshing at once does not keep the database saturated. Writes keep their manual retry.
const BUSY_MS = 30000, READS = new Set(['library_sessions','pool_catalog','wrong_questions','rewards','entry_context','version_list','version_get','monitor']);
let busyUntil = 0;
const busyError = write => { const s = Math.max(1, Math.ceil((busyUntil - Date.now()) / 1000));
  const e = new Error(write ? `伺服器忙碌中，這次尚未確認保存。請等 ${s} 秒後再按一次，不要重新整理頁面。` : `伺服器忙碌中，請等 ${s} 秒後再試，不要重新整理頁面。`);
  e.code = 'server_busy'; e.retryAfter = s; return e; };
export async function createQuizRequest({ getSession, localStudent = null, local = false } = {}) {
  const auth = local ? null : await import('./auth.js');
  const transport = local ? null : createAuthenticatedTransport({ auth, getSession });
  const driveMedia = !local && ['localhost', '127.0.0.1'].includes(location.hostname)
    && document.querySelector('meta[name="quiz-media-backend"]')?.content === 'drive';
  const mediaTransport = driveMedia ? createAuthenticatedTransport({auth, getSession, baseUrl:location.origin}) : null;
  let attemptId = null;
  const readMedia = async (url, context) => {
    const body = { action: 'read', url, attempt_id: context.attempt_id };
    let result = local ? await localCall('/__quiz-media', body)
      : mediaTransport ? await mediaTransport('/__quiz-drive-media', body)
      : await transport('/functions/v1/quiz-media', body);
    if (result.fallback === 'supabase') result = await transport('/functions/v1/quiz-media', body);
    return result;
  };
  configureQuizMedia(async url => (await readMedia(url,{attempt_id:attemptId})).url);
  if (local && !['127.0.0.1', 'localhost'].includes(location.hostname)) throw new Error('本機模式只可在本機使用。');
  async function localCall(path, body) {
    const response = await fetch(path, { method: 'POST', signal: AbortSignal.timeout(body.action === 'freeze' ? 45000 : 20000),
      headers: { 'Content-Type': 'application/json', ...(localStudent === null ? {} : { 'X-Quiz-Demo-Student': String(localStudent) }) }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) { const e = new Error(quizError(result.error)); e.code = result.error; throw e; }
    return result;
  }
  const request = async (action, data = {}) => {
    if (local) {
      const result = await localCall(action === 'publish' ? '/__quiz-media' : '/__quiz-rpc', { action: action === 'publish' ? 'freeze' : action, data });
      if(result.warning){const e=new Error(quizError(result.warning));e.code=result.warning;e.retryAfter=result.retry_after;throw e;}
      if (result.attempt_id) attemptId = result.attempt_id;
      return result;
    }
    if (READS.has(action) && Date.now() < busyUntil) throw busyError(false);
    if(action==='wrong_questions')data={...data,learning_client:1};
    const userId = getSession?.()?.user?.id;
    const identityRevision = testIdentityRevision(userId);
    try {
      const specialized = {learning:'quiz_learning',past_practice:'quiz_learning',question_report:'quiz_question_report',monitor:'quiz_monitor',library_sessions:'quiz_library_sessions',version_list:'quiz_version_browser',version_get:'quiz_version_browser',entry_context:'quiz_entry_context',rewards:'quiz_rewards',wrong_questions:'quiz_wrong_questions',compose:'quiz_compose',rename_paper:'quiz_rename_paper',delete_paper:'quiz_delete_paper',pool_catalog:'quiz_pool_catalog'}[action];
      const result = await transport(action === 'publish' ? '/functions/v1/quiz-media' : specialized ? '/rest/v1/rpc/'+specialized : '/rest/v1/rpc/quiz_action',
        action === 'publish' ? { action: 'freeze', data } : action === 'pool_catalog' ? {} : specialized ? { p_data: action==='past_practice'?{action:'start',...data}: action==='version_list'||action==='version_get'?{...data,action:action==='version_get'?'get':'list'}:data } : { p_action: action, p_data: data });
      if (testIdentityRevision(userId) !== identityRevision)
        throw Object.assign(new Error(quizError('identity_changed')), {code:'identity_changed'});
      if (result.attempt_id) attemptId = result.attempt_id;
      if(result.warning){const e=new Error(quizError(result.warning));e.code=result.warning;e.retryAfter=result.retry_after;throw e;}
      return result;
    } catch (e) {
      if (e.busy) { busyUntil = Date.now() + BUSY_MS; const b = busyError(!READS.has(action)); if (!READS.has(action) && !e.code) b.message = e.message + `（伺服器忙碌，請等 ${b.retryAfter} 秒）`; throw b; }
      if (e.code) e.message = quizError(e.code); throw e;
    }
  };
  request.createMediaScope = (context, options={}) => {
    const revision = testIdentityRevision(context.user_id);
    const {valid=()=>true,...rest}=options;
    const scope = createMediaScope({context,read:readMedia,...rest,
      valid:()=>valid() && (local || (getSession?.()?.user?.id===context.user_id && testIdentityRevision(context.user_id)===revision))});
    return local ? scope : attemptMathLookup(scope,transport,context.attempt_id);
  };
  request.resolveStudyPage=async(url,context)=>{
    const revision=testIdentityRevision(getSession?.()?.user?.id),user=getSession?.()?.user?.id;
    const body={action:'textbook',url,...context};
    const result=local?await localCall('/__quiz-media',body):await transport('/functions/v1/quiz-media',body);
    if(!local&&(getSession?.()?.user?.id!==user||testIdentityRevision(user)!==revision))throw Error('登入身分已變更。');
    return result.url;
  };
  return request;
}
