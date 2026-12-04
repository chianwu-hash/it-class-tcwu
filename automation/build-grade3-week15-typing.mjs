import fs from 'node:fs/promises';
import { WEEK15_LEVELS as levels } from '../grade3/115-1/week15-content.mjs';
const target = new URL('../grade3/115-1/week15.html', import.meta.url);
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const tasks = levels.map(({ id, lang, title, ans, source, hint }) => {
    const field = id === 6 ? `<textarea id="input-level${id}" rows="7"` : `<input id="input-level${id}" type="text"`;
    return `<article id="block-level${id}" class="level${id > 1 ? ' hidden' : ''}${id === 6 ? ' boss' : ''}">
      <div class="level-heading"><span class="language-tag ${lang === 'en' ? 'english' : lang === 'mixed' ? 'mixed' : ''}">${{zh:'中文',en:'英文',mixed:'中英混合'}[lang]}</span><h4>第 ${id} 關｜${title}</h4></div>
      <p>${escape(hint)}</p><pre class="target select-none pointer-events-none" id="target-level${id}">${escape(ans)}</pre>
      <p class="book-ref">${escape(source)}</p><label for="input-level${id}">逐字輸入${id === 6 ? '，依題目換行' : ''}</label>
      ${field} disabled autocomplete="off" autocapitalize="off" spellcheck="false" onpaste="return false" ondrop="return false">${id === 6 ? '</textarea>' : ''}
      <button type="button" onclick="checkLevel(${id})" disabled>檢查第 ${id} 關</button>
      <div id="msg-level${id}" class="level-message" role="status" aria-live="polite"></div></article>`;
}).join('\n');
const section = `<!-- WEEK15_TYPING -->
    <section id="typing" class="card card-amber">
      <div class="card-heading"><span class="icon"><i class="fa-solid fa-keyboard" aria-hidden="true"></i></span><h2>快手中英打｜狐狸的故事 × My School Bag</h2></div>
      <div class="card-body"><p>完成前五關合計一片葉，第六關完成再得一朵花。從自己本週的進度繼續。</p>
      <p id="progress-status" class="identity-note" role="status" aria-live="polite">請先登入學校 Google 帳號，才能開始闖關並保存進度。</p>
      <div id="typing-levels-container" data-google-activity inert>${tasks}</div>
      <details class="offline-preview"><summary>展開離線練習題目</summary><p>依老師指示在記事本練習。離線練習不會記錄闖關成果。</p>${levels.map(({id,ans})=>'<h4>第 '+id+' 關</h4><pre>'+escape(ans)+'</pre>').join('')}</details>
      </div></section>
    <!-- /WEEK15_TYPING -->`;
const current = (await fs.readFile(target,'utf8')).replaceAll('\r\n','\n');
const html = current.replace(/<!-- WEEK15_TYPING -->[\s\S]*?<!-- \/WEEK15_TYPING -->|<!-- WEEK15_TYPING -->/,section);
if (process.argv.includes('--check')) {
    if (current !== html) throw new Error('Week 15 typing markup is out of date');
} else await fs.writeFile(target,html);
