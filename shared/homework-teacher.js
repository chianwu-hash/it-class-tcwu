import { initPaintRoster } from './paint-roster.mjs?v=20261229';
import { initReading } from './reading-ui.js?v=20261002-bulk-review';
import { initNavbarAuth } from './navbar-auth.js';
import { isTeacher } from './auth.js';
import { homeworkRequest, homeworkStatus } from './homework-api.js?v=20261222-g3';
import { createHomeworkReview } from './homework-review-ui.js?v=20261218-zoom';

const $ = id => document.getElementById(id);
const status = $('homework-status');
const rosterNotice = $('roster-notice');
let session = null, busy = false, generation = 0, selected = null, roster = null, selectedClass = '', searchText = '';
let assignments = [];
const stateLabels = { draft: '草稿', open: '收件中', closed: '已關閉' };

const reviewUI = createHomeworkReview({
  request: async (action, data, edge, review) => {
    const g = generation;
    const r = await homeworkRequest(session, action, data, edge, review);
    if (g !== generation) throw new Error('登入帳號已變更');
    return r;
  },
  isTeacher: () => isTeacher(session),
  onSaved: () => run(load)
});
const paint = initPaintRoster({
  statuses: homeworkStatus,
  read: (id, g) => call('roster', { assignment_id: id }, false, g),
  review: (a, s) => reviewUI.openLatest(a, s.user_id, s.display_name, { drive_file_id: s.drive_file_id })
});
$('paint-toggle').addEventListener('click', () => {
  const panel = $('paint-panel');
  panel.hidden = !panel.hidden;
  $('paint-toggle').setAttribute('aria-expanded', String(!panel.hidden));
  if (panel.hidden) paint.clear();
  else run(g => paint.refresh(assignments, g));
});

const reading = initReading({ root: $('reading-teacher-body'), teacher: true });
function el(tag, text, cls) { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
function lock() {
  document.querySelectorAll('#teacher-tools button,#teacher-tools fieldset').forEach(n => {
    if (!n.closest('#reading-teacher-body')) n.disabled = busy || !isTeacher(session);
  });
  $('roster-panel').setAttribute('aria-busy', String(busy));
}
async function call(action, data, edge, g) {
  if (g !== generation || !isTeacher(session)) throw new Error('請先登入網站教師帳號。');
  const result = await homeworkRequest(session, action, data, edge);
  if (g !== generation) throw new Error('登入帳號已變更。');
  return result;
}
async function run(task) {
  if (busy || !isTeacher(session)) return;
  busy = true; lock(); const g = generation;
  try { await task(g); } catch (e) { if (g === generation) { status.textContent = e.message; rosterNotice.textContent = e.message; } }
  finally { busy = false; lock(); if (g !== generation && isTeacher(session)) setTimeout(() => run(load), 0); }
}

function pickDefaultAssignment(list) {
  return list.find(a => a.state === 'open') || list.find(a => a.state === 'closed') || list[0] || null;
}

function renderSwitcher() {
  const container = $('assignment-list');
  container.replaceChildren();
  if (!assignments.length) {
    const empty = el('div', '', 'hw-assign-empty');
    empty.append(el('span', '目前尚無作業。'));
    const btn = el('button', '＋ 建立第一份作業', 'secondary');
    btn.type = 'button';
    btn.onclick = () => { $('create-panel').open = true; $('title').focus(); };
    empty.append(btn);
    container.append(empty);
    return;
  }
  for (const a of assignments) {
    const gradeLabel = a.course_id === 'grade3-115-1' ? '三年級' : '六年級';
    const chip = el('button', '', 'hw-assign-chip');
    chip.type = 'button';
    chip.dataset.assignmentId = a.id;
    if (a.id === selected) chip.setAttribute('aria-current', 'true');
    chip.append(
      el('span', `${gradeLabel}・第 ${Number(a.week_code)} 週`, 'hw-chip-week'),
      el('span', a.title, 'hw-chip-title')
    );
    const meta = el('span', '', 'hw-chip-meta');
    meta.append(
      el('span', a.class_code === '*' ? `全部${gradeLabel}` : `${a.class_code} 班`),
      el('span', stateLabels[a.state] || a.state, `hw-state-pill ${a.state}`)
    );
    chip.append(meta);
    chip.addEventListener('click', () => {
      if (selected === a.id) return;
      run(async current => {
        selected = a.id;
        rosterNotice.textContent = '';
        await showSelected(current);
        $('assignment-list').querySelector(`[data-assignment-id="${CSS.escape(a.id)}"]`)?.focus({ preventScroll: true });
      });
    });
    container.append(chip);
  }
}

function renderAssignmentHeader(a) {
  const gradeLabel = a.course_id === 'grade3-115-1' ? '三年級' : '六年級';
  $('roster-title').textContent = `${gradeLabel}・第 ${Number(a.week_code)} 週・${a.title}`;
  const meta = $('roster-meta');
  meta.replaceChildren(
    el('span', a.class_code === '*' ? `全部${gradeLabel}` : `${a.class_code} 班`),
    el('span', stateLabels[a.state] || a.state, `hw-state-pill ${a.state}`)
  );
  const toggle = $('roster-toggle');
  toggle.hidden = a.state === 'draft';
  toggle.textContent = a.state === 'open' ? '關閉收件' : '開放收件';
  toggle.onclick = () => {
    if (a.state === 'open' && !confirm(`確定要關閉「${a.title}」的收件嗎？關閉後學生將無法再繳交。`)) return;
    run(async current => {
      const msg = a.state === 'open' ? '正在關閉收件…' : '正在確認學校 Drive 資料夾並開放收件…';
      status.textContent = msg; rosterNotice.textContent = msg;
      await call(a.state === 'open' ? 'set_state' : 'open', { assignment_id: a.id, state: 'closed' }, a.state !== 'open', current);
      await load(current);
      rosterNotice.textContent = a.state === 'open' ? '已關閉收件。' : '已開放收件！';
    });
  };
  const insDetails = $('roster-instructions');
  const text = (a.instructions || '').trim();
  if (text && a.state !== 'draft') {
    const preview = text.replace(/\s+/g, ' ').slice(0, 42) + (text.length > 42 ? '…' : '');
    $('roster-instructions-summary').textContent = `繳交說明：${preview}`;
    $('roster-instructions-body').textContent = text;
    insDetails.hidden = false;
    insDetails.open = false;
  } else {
    insDetails.hidden = true;
  }
}

async function showSelected(g) {
  const a = assignments.find(x => x.id === selected);
  renderSwitcher();
  if (!a) {
    roster = null;
    $('roster-panel').hidden = true;
    return;
  }
  $('roster-panel').hidden = false;
  renderAssignmentHeader(a);
  const isDraft = a.state === 'draft';
  const draftPanel = $('draft-panel');
  $('roster-drive-note').hidden = isDraft;
  $('roster-summary').hidden = isDraft;
  $('roster-filters').hidden = isDraft;
  $('roster-list').hidden = isDraft;
  draftPanel.hidden = !isDraft;

  if (isDraft) {
    roster = null;
    draftPanel.replaceChildren(
      el('p', '這份作業目前為「草稿」，尚未出現在學生交作業頁。確認內容無誤後即可開放收件並建立學校 Drive 資料夾。')
    );
    if (a.instructions?.trim()) draftPanel.append(el('p', `繳交說明：${a.instructions}`, 'feedback'));
    const openBtn = el('button', '開放收件');
    openBtn.type = 'button';
    openBtn.onclick = () => run(async current => {
      const msg = '正在確認學校 Drive 資料夾並開放收件…';
      status.textContent = msg; rosterNotice.textContent = msg;
      await call('open', { assignment_id: a.id }, true, current);
      await load(current);
      rosterNotice.textContent = '已開放收件！學生現在可以上傳作品。';
    });
    draftPanel.append(openBtn);
    return;
  }

  await loadRoster(g);
}

async function load(g) {
  paint.clear();
  const data = await call('list', {}, false, g);
  assignments = [...data.assignments].sort((x, y) => Number(y.week_code) - Number(x.week_code) || String(y.created_at || '').localeCompare(String(x.created_at || '')));
  status.textContent = `共 ${assignments.length} 份作業。單檔上限 ${Math.floor(data.max_file_bytes / 1048576)} MB，點選上方作業即可立即切換收件牆。`;
  if (!selected || !assignments.some(a => a.id === selected)) {
    selected = pickDefaultAssignment(assignments)?.id || null;
  }
  await showSelected(g);
  await paint.refresh(assignments, g, roster);
}

async function loadRoster(g) {
  const scrollY = window.scrollY;
  try {
    roster = await call('roster', { assignment_id: selected }, false, g);
  } catch (e) {
    if (g === generation) {
      roster = null;
      $('roster-list').replaceChildren();
      $('roster-summary').replaceChildren();
    }
    throw e;
  }
  renderRoster();
  if (Math.abs(window.scrollY - scrollY) > 40) window.scrollTo(0, scrollY);
}

function renderRoster() {
  if (!roster) return;
  const classes = [...new Set(roster.students.map(s => s.class_code))];
  if (!classes.includes(selectedClass)) selectedClass = classes[0] || '';
  const filterClass = $('class-filter'); filterClass.replaceChildren();
  for (const cls of classes) { const o = el('option', `${cls} 班`); o.value = cls; filterClass.append(o); }
  filterClass.value = selectedClass;
  const students = roster.students.filter(s => s.class_code === selectedClass);
  const summary = $('roster-summary'); summary.replaceChildren();
  for (const code of ['missing', 'submitted', 'needs_revision', 'passed']) {
    summary.append(el('span', `${homeworkStatus[code]} ${students.filter(s => s.status === code).length} 人`));
  }
  const container = $('roster-list'); container.replaceChildren();
  const filter = $('status-filter').value;
  for (const s of students.filter(s => (filter === 'all' || s.status === filter) && `${s.seat_no} ${s.display_name}`.includes(searchText))) {
    const row = el('article', '', 'hw-card'), body = el('div', '', 'hw-card-body');
    body.append(el('h3', `${s.seat_no} 號 ${s.display_name}`), el('span', homeworkStatus[s.status], `badge ${s.status}`));
    if (s.upload_id) {
      const a = roster.assignment;
      row.append(reviewUI.thumbnail(a, { id: s.upload_id, file_name: s.file_name, file_size: 0, drive_file_id: s.drive_file_id }, () => reviewUI.openLatest(a, s.user_id, s.display_name, { drive_file_id: s.drive_file_id }).catch(e => { status.textContent = e.message; rosterNotice.textContent = e.message; })));
      const link = el('a', s.file_name, 'file-name'); link.href = `https://drive.google.com/file/d/${encodeURIComponent(s.drive_file_id)}/view`; link.target = '_blank'; link.rel = 'noopener noreferrer';
      const p = el('p'); p.append(link); body.append(p, el('p', new Date(s.submitted_at).toLocaleString('zh-TW'), 'note'));
      const actions = el('div', '', 'hw-quick');
      for (const code of ['passed', 'needs_revision', ...(s.status === 'submitted' ? [] : ['submitted'])]) {
        const button = el('button', code === 'passed' ? '過關' : code === 'needs_revision' ? '再努力' : '收回評比', code === 'passed' ? '' : 'secondary');
        button.addEventListener('click', () => run(async current => {
          await homeworkRequest(session, 'save', { assignment_id: a.id, upload_id: s.upload_id, status: code }, false, true);
          if (current !== generation) return;
          paint.clear();
          await loadRoster(current);
          await paint.refresh(assignments, current, roster);
          const msg = code === 'submitted' ? '已收回評比，恢復待評；作品、批註與回饋保留，努力樹已同步。' : '評比與努力樹紀錄已同步保存。';
          status.textContent = msg; rosterNotice.textContent = msg;
        }));
        if (code === 'submitted') button.classList.add('hw-retract');
        button.setAttribute('aria-pressed', String(s.status === code));
        actions.append(button);
      }
      const history = el('button', '繳交歷史', 'hw-history-link'); history.onclick = () => reviewUI.openHistory(a, s.user_id, s.display_name); body.append(actions, history);
    } else row.append(el('div', '等待作品', 'hw-thumb'));
    row.append(body);
    container.append(row);
  }
  if (!container.children.length) container.append(el('p', '這個篩選條件下沒有學生。', 'note'));
  lock();
}

$('status-filter').addEventListener('change', renderRoster);
$('class-filter').addEventListener('change', e => { selectedClass = e.target.value; renderRoster(); });
$('student-search').addEventListener('input', e => { searchText = e.target.value.trim(); renderRoster(); });
$('refresh-homework').addEventListener('click', () => { rosterNotice.textContent = ''; run(load); reading.refresh(); });
const syncCourseClassPattern = () => {
  const isG3 = $('course-id')?.value === 'grade3-115-1';
  if ($('class-code')) $('class-code').pattern = isG3 ? '\\*|3[0-9]{2}' : '\\*|6[0-9]{2}';
  if ($('class-code-note')) $('class-code-note').textContent = isG3
    ? '* 代表全部三年級；也可填 301～306 等班級。'
    : '* 代表全部六年級；也可填 603、604 等班級。';
};
$('course-id')?.addEventListener('change', syncCourseClassPattern);
syncCourseClassPattern();
$('create-homework').addEventListener('submit', e => {
  e.preventDefault();
  run(async g => {
    const created = await call('create', { course_id: $('course-id')?.value || 'grade6-115-1', week_code: String(Number($('week').value)).padStart(2, '0'), class_code: $('class-code').value.trim(), title: $('title').value.trim(), instructions: $('instructions').value }, false, g);
    $('title').value = ''; $('instructions').value = ''; $('create-panel').open = false;
    if (created?.assignment?.id) selected = created.assignment.id;
    else if (created?.id) selected = created.id;
    await load(g);
    const msg = '作業草稿已保存。請確認內容後按「開放收件」。';
    status.textContent = msg; rosterNotice.textContent = msg;
  });
});

initNavbarAuth({
  onSessionResolved(next) {
    const changed = session?.user?.id !== next?.user?.id; session = next;
    if (changed) { generation++; paint.reset(); selected = null; roster = null; assignments = []; reviewUI.reset(); $('assignment-list').replaceChildren(); $('roster-panel').hidden = true; rosterNotice.textContent = ''; }
    const ok = isTeacher(session);
    $('teacher-tools').hidden = !ok;
    if (changed) reading.setSession(ok ? session : null);
    lock();
    if (!session?.user) { status.textContent = '請先登入網站教師帳號（chianwu@gmail.com）。'; return; }
    if (!ok) { status.textContent = '這個帳號沒有教師收件權限。'; return; }
    if (changed) {
      if (location.hash === '#paint-panel') {
        $('paint-panel').hidden = false;
        $('paint-toggle').setAttribute('aria-expanded', 'true');
      }
      setTimeout(() => run(load), 0);
    }
  }
});
