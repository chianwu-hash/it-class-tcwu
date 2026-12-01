import fs from 'node:fs/promises';
import { WEEK14_LEVELS as levels } from '../grade3/115-1/week14-content.mjs';

const course = new URL('../grade3/115-1/', import.meta.url);
const target = new URL('week14.html', course);
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const icon = (name) => '<i class="fa-solid fa-' + name + '" aria-hidden="true"></i>';
const section = (id, title, symbol, color, body) => `
    <section id="${id}" class="card card-${color}">
      <div class="card-heading"><span class="icon">${icon(symbol)}</span><h2>${title}</h2></div>
      <div class="card-body">${body}</div>
    </section>`;
const assetNames = [
    'download', 'wallpaper', 'delete', 'restore', 'empty', 'infographic'
];
for (const name of assetNames) {
    const file = new URL('images/week14/week14-' + name + '-1920x1080-q80.webp', course);
    await fs.access(file);
}
const infographicReceipt = JSON.parse(await fs.readFile(new URL('images/week14/infographic.json', course), 'utf8'));
const image = (name, alt, caption = '') => {
    const version = name === 'empty' ? '?v=20261201-cleanup-guide' : '';
    const url = name === 'infographic' ? infographicReceipt.url : 'images/week14/week14-' + name + '-1920x1080-q80.webp' + version;
    return `<figure><a class="infographic-link" href="${url}" data-image-lightbox aria-haspopup="dialog" aria-label="放大圖片：${alt}"><img src="${url}" width="1920" height="1080" loading="lazy" decoding="async" alt="${alt}"></a>${caption ? '<figcaption>' + caption + '</figcaption>' : ''}</figure>`;
};
const showOperations = (items) => '<div class="operation-grid">' + items.map((item) => image(...item)).join('') + '</div>';
const graphic = image('infographic', '下載後找檔案、設成桌布、刪除後到資源回收筒、還原後回原資料夾。', '點圖放大。');
const wallpaperPage = 'https://www.dora-world.com.tw/download.php';
const assignedWallpaper = 'https://www.dora-world.com.tw/download.php?file=upload/2026_10_30_1402271.jpg';
const wallpaperJapan = 'https://dora-world.com/wallpaper';
const outsideLink = (href, text) => `<a class="action" href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
const download = section('download', '任務一｜下載圖片，找到它', 'download', 'sky', `
    <p class="lead">全班下載老師指定的同一張電腦版月曆桌布。</p>
    <p>${outsideLink(assignedWallpaper, '下載指定桌布｜2026 年 11 月電腦版')}</p>
    <ol class="steps">
      <li>按上方的下載按鈕。如果 Chrome 問你要存到哪裡，先看清楚資料夾，再按「儲存」。</li>
      <li>打開 Chrome 右上角的下載匣，找到剛下載的那一筆。把滑鼠移到檔名上，點資料夾圖示「在資料夾中顯示」。</li>
      <li>看檔案總管上方的路徑列。跟同桌說出圖片的<strong>檔名</strong>和<strong>存放的資料夾</strong>。</li>
    </ol>
    <p class="notice">右上角找不到下載匣，可以開啟 Chrome 選單的「下載」，再找剛才那一筆。</p>
    ${image('download', '桌布網站按下載，再從 Chrome 下載匣選在資料夾中顯示。', '操作示意。檔名和存放位置請以自己的電腦為準。')}
    <p class="book-ref">課本第 4 課 p.74–75、p.83。Chrome 下載介面為教師補充。</p>`);
const wallpaper = section('wallpaper', '任務二｜用圖片換桌布', 'image', 'teal', `
    <ol class="steps">
      <li>在<strong>檔案總管</strong>對剛找到的圖片檔按右鍵。</li>
      <li>選「設成桌面背景」，最小化視窗，看看桌面有沒有換好。</li>
    </ol>
    <p class="notice">選單裡找不到這個選項，請先告訴老師。看完示範就接著做下一個任務。</p>
    ${image('wallpaper', '在檔案總管對圖片檔按右鍵，選設成桌面背景。')}
    <p class="book-ref">課本第 3 課 p.60「老師說」。</p>`);
const restore = section('restore', '任務三｜刪除，再把圖片找回來', 'rotate-left', 'violet', `
    <ol class="steps">
      <li>選取自己的練習圖，按 <kbd>Delete</kbd> 或檔案總管的刪除圖示。看看原資料夾裡還找不找得到它。</li>
      <li>從桌面打開「資源回收筒」，找到同名圖片，按右鍵選「還原」。</li>
      <li>回剛才的資料夾找到同一張圖片，再打開它給老師看。</li>
    </ol>
    ${showOperations([
        ['delete', '練習圖從原資料夾移到資源回收筒。'],
        ['restore', '在資源回收筒選還原，再回原資料夾找到同名檔案。']
    ])}
    <div class="teacher-demo" id="empty-recycle-bin">
      <h3>動手練習｜清理資源回收筒</h3>
      <p class="notice"><strong>先看清楚再清理！</strong> 這個動作會刪除回收筒裡的所有檔案，清理後無法從回收筒還原。<strong>確認裡面只有今天可重新下載的練習圖，才可以清理。</strong>看到其他檔案或不確定時，先停下來請老師確認。</p>
      ${image('empty', '先確認回收筒內只有可重新下載的練習圖。到桌面對資源回收筒按右鍵，選清理資源回收筒，再確認筒內已空。', '先把剛還原的練習圖再刪除，接著看圖操作。點圖放大。')}
      <ol class="steps">
        <li>確認圖片已還原到原資料夾，再刪除同一張練習圖。</li>
        <li>打開資源回收筒，確認裡面只有剛刪除的練習圖。</li>
        <li>對桌面的「資源回收筒」圖示按右鍵，選「清理資源回收筒」。看到確認視窗時，再核對一次才按確認。</li>
        <li>打開回收筒，看看是不是空了。還想使用這張圖，就回任務一重新下載。</li>
      </ol>
    </div>
    <p class="book-ref">課本第 4 課 p.90。</p>`);
const tasks = levels.map(({ id, lang, title, ans, source, hint }) => {
    const field = id === 6 ? `<textarea id="input-level${id}" rows="5"` : `<input id="input-level${id}" type="text"`;
    return `<article id="block-level${id}" class="level${id > 1 ? ' hidden' : ''}${id === 6 ? ' boss' : ''}">
        <div class="level-heading"><span class="language-tag ${lang === 'en' ? 'english' : lang === 'mixed' ? 'mixed' : ''}">${{ zh: '中文', en: '英文', mixed: '中英混合' }[lang]}</span><h4>第 ${id} 關｜${title}</h4></div>
        <p>${escape(hint)}</p>
        <pre class="target select-none pointer-events-none" id="target-level${id}">${escape(ans)}</pre>
        <p class="book-ref">${source}</p>
        <label for="input-level${id}">逐字輸入${id === 6 ? '，依題目換行' : ''}</label>
        ${field} disabled autocomplete="off" autocapitalize="off" spellcheck="false" onpaste="return false" ondrop="return false">${id === 6 ? '</textarea>' : ''}
        <button type="button" onclick="checkLevel(${id})" disabled>檢查第 ${id} 關</button>
        <div id="msg-level${id}" class="level-message" role="status" aria-live="polite"></div>
      </article>`;
}).join('\n');
const fast = section('fast-tasks', '快手任務｜做完主線再選一項', 'bolt', 'amber', `
    <div class="quick-grid">
      <article><h3>桌布自由換</h3><p>再下載 1–2 張電腦版圖片。在檔案總管找到新圖，選一張設成自己的桌布。</p>
        ${outsideLink(wallpaperPage, '台灣桌布')} ${outsideLink(wallpaperJapan, '日本桌布')}</article>
      <article><h3>中英打六關</h3><p>練魚屋和顏色問答，從自己的進度續練。</p><a class="action" href="#typing">開始中英打</a></article>
      <article><h3>中英打基礎</h3><p>練注音選字或英打指法，從自己的進度繼續。</p><a class="action" href="zhuyin-foundation.html">中打基礎</a> <a class="action" href="typing-foundation.html">英打基礎</a></article>
      <article><h3>考前練功坊</h3><p>從期末範圍的已教單元，選一科接著練。</p><a class="action" href="quiz-library.html">前往考前練功坊</a></article>
    </div>
    <div id="typing" class="typing-area">
      <h3>${icon('keyboard')} 魚屋 × 顏色小偵探</h3>
      <p>前五關完成合計<strong>一片葉</strong>，第六關完成再得<strong>一朵花</strong>。</p>
      <p id="progress-status" class="identity-note" role="status" aria-live="polite">請先登入學校 Google 帳號，才能開始闖關並保存進度。</p>
      <div id="typing-levels-container" data-google-activity inert>${tasks}</div>
      <details class="offline-preview"><summary>展開離線練習題目</summary><p>依老師指示在記事本練習。離線練習不會記錄闖關成果。</p>${levels.map(({ id, ans }) => '<h4>第 ' + id + ' 關</h4><pre>' + escape(ans) + '</pre>').join('')}</details>
    </div>`);

const html = `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>第 14 週｜下載的圖片去哪了？</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
  <link rel="stylesheet" href="week14.css?v=20261201">
  <link rel="stylesheet" href="../../shared/image-lightbox.css?v=20261111">
</head>
<body>
  <a class="skip-link" href="#main">跳到本週任務</a>
  <script src="navbar.js?v=20261201-week14"></script>
  <header class="hero">
    <div class="page-width">
      <span class="badge">${icon('star')} 三年級｜第 14 週</span>
      <h1>下載的圖片去哪了？</h1>
      <p>找出圖片、換成桌布，再把刪掉的練習圖救回來。</p>
      <i class="fa-solid fa-folder-open hero-icon" aria-hidden="true"></i>
    </div>
  </header>
  <main id="main" class="page-width">
    <nav class="section-links" aria-label="本週任務導覽">
      <a href="#download">${icon('download')} 下載找檔</a>
      <a href="#wallpaper">${icon('image')} 換桌布</a>
      <a href="#restore">${icon('rotate-left')} 刪除與還原</a>
      <a href="#fast-tasks">${icon('bolt')} 快手任務</a>
    </nav>
${section('infographic', '本週重點圖卡', 'map', 'sky', graphic)}
${download}
${wallpaper}
${restore}
${fast}
  </main>
  <footer class="page-width page-footer"><a class="text-link" href="index.html">回三年級任務地圖</a></footer>
  <script type="module" src="week14.js?v=20261201"></script>
  <script type="module">
    import { initImageLightbox } from '../../shared/image-lightbox.js';
    initImageLightbox();
  </script>
</body>
</html>
`;

if (process.argv.includes('--check')) {
    const existing = (await fs.readFile(target, 'utf8')).replaceAll('\r\n', '\n');
    if (existing !== html) throw new Error('Week 14 HTML is out of date');
} else {
    await fs.writeFile(target, html);
}
