import { initReading } from './reading-ui.js?v=20261211-rubric';
import { createHomeworkDropzone } from './homework-dropzone.js';
import { makeHomeworkThumbnail } from './homework-thumbnails.js?v=20261218-pdf-grid4';
import { initNavbarAuth } from './navbar-auth.js';
import { isTeacher } from './auth.js';
import { homeworkRequest, homeworkStatus } from './homework-api.js?v=20261222-g3';
import { createHomeworkReview } from './homework-review-ui.js?v=20261218-zoom';
const status = document.getElementById('homework-status');
const list = document.getElementById('homework-list');
const refresh = document.getElementById('refresh-homework');
const readingRoot = document.getElementById('reading-body');
const reading = readingRoot ? initReading({ root: readingRoot }) : null;
let session = null, busy = false, generation = 0, maxSize = 104857600, pendingStorageKey = null;
const reviewUI=createHomeworkReview({request:async(action,data,edge,review)=>{const g=generation;const r=await homeworkRequest(session,action,data,edge,review);if(g!==generation)throw new Error('登入帳號已變更');return r;},isTeacher:()=>false});
function el(tag, text, cls) { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
function lock() { refresh.disabled = busy || !session?.user; list.querySelectorAll('fieldset').forEach(n => { n.disabled = busy || !session?.user; }); }
async function run(task) {
  if (busy || !session?.user) return;
  busy = true; lock(); const g = generation;
  try { await task(g); } catch (e) {
    if (e.code === 'upload_expired' && pendingStorageKey) sessionStorage.removeItem(pendingStorageKey);
    if (g === generation) status.textContent = e.message || '連線中斷，請接續重試。';
  }
  finally { busy = false; lock(); if (g !== generation && session?.user) setTimeout(() => run(load),0); }
}
async function call(action, data, edge, g) {
  if (g !== generation) throw new Error('登入身分已變更，請重新操作。');
  const result = await homeworkRequest(session, action, data, edge);
  if (g !== generation) throw new Error('登入身分已變更，請重新操作。');
  return result;
}
async function load(g) {
  const data = await call('list', {}, false, g); maxSize = data.max_file_bytes;
  list.replaceChildren();
  status.textContent = data.assignments.length ? `每份作業一個檔案，最多 ${Math.floor(maxSize/1048576)} MB。可交圖片、影片、文件或 Scratch。` : '目前還沒有老師開放的作業。';
  if (data.teacher) status.textContent = '你目前是老師帳號；請至收件後台管理作業。學生使用名冊中的學校帳號交件。';
  const ordered = [...data.assignments].sort((x, y) => {
    const xNeeds = (x.state === 'open' && !x.submission) ? 0 : 1;
    const yNeeds = (y.state === 'open' && !y.submission) ? 0 : 1;
    if (xNeeds !== yNeeds) return xNeeds - yNeeds;
    return Number(y.week_code) - Number(x.week_code);
  });
  for (const a of ordered) {
    const card = el('section', '', 'card assignment-file'); card.append(el('h2', `第 ${Number(a.week_code)} 週・${a.title}`));
    card.append(el('p', a.instructions, 'feedback'));
    const s = a.submission;
    card.append(el('span', homeworkStatus[s?.status || 'missing'], `badge ${s?.status || ''}`));
    if (s) card.append(el('p', `${s.file_name} · ${new Date(s.submitted_at).toLocaleString('zh-TW')}`, 'file-name'));
    if (s?.feedback) card.append(el('p', `老師回饋：${s.feedback}`, 'feedback'));
    if(s){const history=el('button','查看作品、批註與繳交歷史','secondary');history.type='button';history.onclick=()=>reviewUI.openHistory(a,null,'我的作品');card.append(history);}
    if (a.state !== 'open' || data.teacher) { card.append(el('p', a.state === 'closed' ? '老師已關閉收件。' : '請使用學生帳號繳交。', 'note')); list.append(card); continue; }
    const form = el('form'), field = el('fieldset'), input = el('input'); input.type = 'file'; input.required = true;
    input.accept = '.mp4,.webm,.mov,.pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.ods,.sb3,.txt,.zip';
    input.id = `file-${a.id}`; const label = el('label', s ? '選擇新的作品版本' : '選擇作品檔案'); label.htmlFor = input.id;
    const button = el('button', s ? '確認重交新版本' : '確認上傳交作業'); button.type = 'submit';
    const progress = el('progress'); progress.max = 100; progress.value = 0; progress.hidden = true; progress.setAttribute('aria-label','上傳進度');
    const note = el('p', '選好檔案後請按上方按鈕送出；若連線中斷，保留此頁再按一次即可接續。', 'note');
    const dropzone = createHomeworkDropzone(input, { isLocked: () => busy || field.disabled || !session?.user, maxBytes: () => maxSize });
    field.append(label,dropzone,el('p',s ? '重交會保留舊檔，最新版本將重新等待老師評比。' : '', 'note'),button); form.append(field,progress,note);
    if (s) {
      const details = el('details', '', 'submission-details');
      details.append(el('summary', '修改作品／重新繳交'), form);
      card.append(details);
    } else {
      const panel = el('div', '', 'submission-panel');
      panel.append(form);
      card.append(panel);
    }
    list.append(card);
    form.addEventListener('submit', e => { e.preventDefault(); run(async current => {
      const file = input.files[0]; if (!file) return;
      if (!file.size || file.size > maxSize) throw new Error(`請選擇非空白且不超過 ${Math.floor(maxSize/1048576)} MB 的檔案。`);
      progress.hidden = false; progress.value = 0; note.textContent = '準備上傳中（0%）…';
      try {
      status.textContent = '正在確認檔案，請稍候…';
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer())), x => x.toString(16).padStart(2,'0')).join('');
      const key = `homework-upload:${session.user.id}:${a.id}`;
      pendingStorageKey = key;
      let pending; try { pending = JSON.parse(sessionStorage.getItem(key)); } catch { /* Optional recovery metadata. */ }
      if (!pending || pending.sha256 !== digest || pending.name !== file.name || pending.size !== file.size || pending.expires < Date.now()) {
        pending = { id: crypto.randomUUID(), sha256: digest, name: file.name, size: file.size, expires: Date.now()+86400000 };
        // Only a temporary upload handle. No completed progress, tokens or file bytes.
        sessionStorage.setItem(key, JSON.stringify(pending));
      }
      let result = await call('prepare', { assignment_id: a.id, id: pending.id, file_name: file.name, file_size: file.size, sha256: digest }, true, current);
      let stalls = 0;
      while (!result.done) {
        if (!Number.isInteger(result.offset) || result.offset < 0 || result.offset > file.size || stalls > 2) throw new Error('上傳暫停，請按接續重試。');
        progress.value = Math.floor(result.offset/file.size*100); note.textContent = `已上傳 ${progress.value}%`;
        status.textContent = `正在上傳 ${file.name}（${progress.value}%）…請保留此頁。`;
        const form = new FormData(); form.set('assignment_id',a.id); form.set('id',pending.id); form.set('offset',String(result.offset));
        form.set('chunk',file.slice(result.offset,Math.min(result.offset+4*1024*1024,file.size)),'chunk.bin');
        const next = await call('chunk', form, true, current);
        stalls = next.offset <= result.offset ? stalls+1 : 0; result = next;
      }
      sessionStorage.removeItem(key); progress.value = 100; note.textContent = '上傳完成（100%）';
      let thumbnailFailed=false;
      if(/\.(png|jpe?g|webp|gif|pdf)$/i.test(file.name)) {
        status.textContent='作業已繳交，正在準備預覽縮圖…';
        try {const thumbnail=await makeHomeworkThumbnail(file);await call('thumbnail_save',{assignment_id:a.id,upload_id:pending.id,file:thumbnail},false,current)}
        catch (err) {console.warn('homework thumbnail failed', err); thumbnailFailed=true}
      }
      await load(current);
      status.textContent = '上傳完成！已繳交，雲端檔案已確認完整！等待老師評比。'+(thumbnailFailed?' 縮圖稍後補建，不必重交。':'');
      } catch (error) {
        progress.hidden = true;
        note.textContent = '這次上傳尚未確認完成，請更新繳交狀態，或按上方按鈕接續重試。';
        throw error;
      }
    }); });
  }
  lock();
}
refresh.addEventListener('click', () => {run(load);reading?.refresh();});
initNavbarAuth({ onSessionResolved(next) {
  const changed = session?.user?.id !== next?.user?.id; session = next;
  if(changed)reviewUI.reset();
  document.getElementById('teacher-homework').classList.toggle('hidden',!isTeacher(session));
  if (changed) { generation++; list.replaceChildren(); }
  if (changed || !session?.user) reading?.setSession(isTeacher(session)?null:session);
  lock();
  if (!session?.user) { status.textContent = '請先登入學校 Google 帳號。'; return; }
  if (changed) setTimeout(() => run(load),0);
} });
