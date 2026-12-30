const weeks = ['17', '18'];
const labels = { all: '全班', missing: '未繳交', passed: '已過關', bonus: '可加分' };

export function paintAssignments(assignments) {
  return weeks.map(week => {
    const found = assignments.filter(a => a.course_id === 'grade3-115-1' &&
      a.week_code === week && a.class_code === '*' && ['open', 'closed'].includes(a.state));
    if (found.length !== 1) throw new Error('第 ' + week + ' 週找不到唯一的三年級全年級作業，請先確認收件設定。');
    return found[0];
  });
}

export function combinePaintRosters(rosters) {
  const mismatch = () => { throw new Error('兩週名冊或繳交資料不一致，請更新作業與收件後再試。'); };
  const rows = new Map();
  for (const [index, roster] of rosters.entries()) {
    if (!Array.isArray(roster.students) || roster.assignment.week_code !== weeks[index]) mismatch();
    for (const s of roster.students) {
      // Never join by display name. Students who have not signed in still have an enrollment email.
      const key = s.email?.trim().toLowerCase();
      if (!key || !/^3\d{2}$/.test(s.class_code) || !['submitted', 'passed', 'needs_revision', 'missing'].includes(s.status)
          || Boolean(s.upload_id) !== (s.status !== 'missing') || (s.upload_id && !s.user_id)) mismatch();
      if (!index && !rows.has(key)) {
        rows.set(key, { cls: s.class_code, seat: s.seat_no, name: s.display_name, entries: [] });
      }
      const row = rows.get(key);
      if (!row || row.entries.length !== index || row.cls !== s.class_code || row.seat !== s.seat_no ||
          (index && (row.name !== s.display_name || row.entries[0].user_id !== s.user_id))) mismatch();
      row.entries.push(s);
    }
  }
  if (rosters.length !== 2) mismatch();
  for (const row of rows.values()) {
    if (row.entries.length !== 2) mismatch();
    row.result = ['missing', 'passed', 'bonus'][row.entries.filter(s => s.upload_id).length];
  }
  return [...rows.values()].sort((a,b) => a.cls.localeCompare(b.cls) || a.seat - b.seat);
}

export function initPaintRoster({ read, review, statuses }) {
  const $ = id => document.getElementById(id);
  const panel = $('paint-panel'), cls = $('paint-class'), search = $('paint-search');
  const info = $('paint-info'), body = $('paint-body'), controls = $('paint-controls');
  const buttons = [...$('paint-counts').querySelectorAll('button')];
  let rows = [], sources = [], filter = 'all', version = 0;

  function clear() {
    ++version;
    rows = []; sources = [];
    controls.hidden = true;
    body.replaceChildren();
    info.textContent = '';
  }
  function reset() {
    clear();
    panel.hidden = true;
    cls.replaceChildren();
    search.value = '';
    filter = 'all';
    $('paint-toggle').setAttribute('aria-expanded', 'false');
  }
  function render() {
    const students = rows.filter(row => row.cls === cls.value);
    for (const button of buttons) {
      const code = button.dataset.filter;
      const count = code === 'all' ? students.length : students.filter(row => row.result === code).length;
      button.textContent = labels[code] + ' ' + count + ' 人';
      button.setAttribute('aria-pressed', String(filter === code));
    }
    body.replaceChildren();
    const query = search.value.trim();
    for (const row of students) {
      if (filter !== 'all' && filter !== row.result) continue;
      if (query && !( /^\d+$/.test(query) ? Number(query) === Number(row.seat) : row.name.includes(query))) continue;
      const tr = body.insertRow();
      const who = document.createElement('th');
      who.scope = 'row';
      who.textContent = row.seat + ' 號 ' + row.name;
      tr.append(who);
      row.entries.forEach((s,i) => {
        const td = tr.insertCell();
        if (!s.upload_id) { td.textContent = '未繳交'; return; }
        const link = document.createElement('button');
        link.type = 'button';
        link.className = 'paint-review ' + s.status;
        link.textContent = s.status === 'submitted' ? '已交待評' : statuses[s.status];
        link.setAttribute('aria-label', who.textContent + ' 第 ' + weeks[i] + ' 週 ' + link.textContent + '，查看作品');
        link.onclick = async () => {
          const current = version;
          try { await review(sources[i], s); }
          catch (e) { if (version === current) info.textContent = e.message; }
        };
        td.append(link);
      });
      const result = tr.insertCell();
      result.className = 'paint-' + row.result;
      result.textContent = labels[row.result];
    }
    info.textContent = body.rows.length ? cls.value + ' 班 · 顯示 ' + body.rows.length + ' 人，點繳交狀態可查看作品。' : '這個條件下沒有學生。';
  }
  async function refresh(assignments, generation, freshRoster) {
    clear();
    if (panel.hidden) return;
    const current = version;
    info.textContent = '正在核對兩週名冊…';
    try {
      const pair = paintAssignments(assignments);
      const rosters = await Promise.all(pair.map(a => freshRoster?.assignment.id === a.id ? freshRoster : read(a.id, generation)));
      if (current !== version) return;
      if (rosters.some((r,i) => r.assignment?.id !== pair[i].id)) throw new Error('作業不符，請重新整理。');
      rows = combinePaintRosters(rosters);
      sources = pair;
      const prev = cls.value;
      const classes = [...new Set(rows.map(row => row.cls))];
      if (!classes.length) throw new Error('尚未取得三年級名冊。');
      cls.replaceChildren(...classes.map(c => new Option(c + ' 班', c)));
      if (classes.includes(prev)) cls.value = prev;
      controls.hidden = false;
      render();
    } catch (error) {
      if (current === version) { clear(); info.textContent = error.message; }
    }
  }
  cls.onchange = () => { search.value = ''; render(); };
  search.oninput = render;
  for (const b of buttons) b.onclick = () => { filter = b.dataset.filter; render(); };
  return { reset, clear, refresh };
}
