import {applySourceCrop, sourceCropStyle} from './quiz-source-crop.mjs';

// The cache belongs to one attempt or room only. Only ask for visible media,
// in small batches. A miss or a failed lookup keeps the normal image path.
export function createMathLookup(read, active) {
  const pending = new Map(), cache = new Map();
  let running = false;
  async function flush() {
    while (pending.size) {
      const batch = [...pending.keys()].slice(0, 24);
      let result;
      try { if (active()) result = await read(batch); } catch { /* fall back */ }
      for (const url of batch) {
        const value = active() && result?.[url];
        if (!result || !active()) cache.delete(url);
        pending.get(url)(typeof value?.text === 'string' ? value : null);
        pending.delete(url);
      }
    }
    running = false;
    while (cache.size > 128) cache.delete(cache.keys().next().value);
  }
  return media => {
    if (!active() || media?.kind !== 'image' || media.viewBox ||
        !/^(圖片|書商原圖|原卷圖表|原卷圖形或證明資料|數學參考公式|.{1,32}（第 \d+ 頁）)$/.test(media.alt)) return null;
    const url = media.url;
    if (!/^https:\/\/(?:quiz-media\.invalid\/[a-f0-9-]{36}|partner-media\.invalid)\/[a-f0-9]{64}$/.test(url)) return null;
    if (!cache.has(url)) {
      cache.set(url, new Promise(resolve => pending.set(url, resolve)));
      if (!running) { running = true; queueMicrotask(flush); }
    }
    return cache.get(url);
  };
}

export function attemptMathLookup(scope, transport, attempt) {
  if (globalThis.location?.pathname.startsWith('/grade9/') && attempt) {
    scope.math = createMathLookup(urls => transport('/rest/v1/rpc/quiz_math_display',
      {p_attempt:attempt,p_room:null,p_urls:urls}), scope.active);
  }
  return scope;
}

function typeset(render, text) {
  const node = document.createElement('span');
  const content = render(node, {text,media:[]}, {strict:true,loadMedia:false});
  node.replaceChildren(...content.childNodes);
  node.className = 'quiz-math-display';
  Object.assign(node.style, {whiteSpace:'pre-line',overflowWrap:'anywhere',lineHeight:'1.85'});
  for (const formula of node.querySelectorAll('.katex')) {
    Object.assign(formula.parentElement.style, {
      display:'inline-block',maxWidth:'100%',overflowX:'auto',verticalAlign:'middle',paddingBlock:'0.15em'
    });
  }
  return node;
}

// Use the original text as a key, never the position or correctness of a choice.
export function typesetChoice(box, content, prompt, scope, render) {
  if (!prompt || content.layout || content.media?.length) return;
  const lookup = scope?.math?.(prompt);
  lookup?.then(data => {
    const text = data?.options?.[content.text];
    if (typeof text !== 'string' || !scope.active() || !box.isConnected) return;
    box.replaceChildren(typeset(render,text));
  }).catch(() => {});
}

// Reuse the same strict KaTeX renderer. No server-supplied HTML, URLs or
// markup attributes are accepted. Mixed sources retain authorized diagrams.
export async function showMath({lookup, figure, element, scope, render, resolve}) {
  const data = await lookup;
  if (!data || !scope.active() || !figure.isConnected) return false;
  const node = typeset(render, data.text);
  const crops = data.crops ?? [];
  if (!Array.isArray(crops) || crops.length > 4 || crops.some(c => !sourceCropStyle(c))) return false;
  if (crops.length) {
    const src = await resolve(element.dataset.quizMediaUrl);
    if (!scope.active() || !figure.isConnected) return false;
    for (const crop of crops) {
      const link = document.createElement('span'), img = element.cloneNode(false);
      img.alt = '原題附圖';
      if (!img.hasAttribute('data-partner-image')) link.dataset.imageLightbox = '';
      applySourceCrop(link,img,crop);
      // A nearby line of the proof extends into the diagram's upper margin.
      // Mask that corner without trimming off the lower vertex label.
      if (crop.trimCorner === true) link.style.clipPath = 'polygon(8% 0,100% 0,100% 100%,0 100%,0 50%,8% 50%)';
      link.append(img);
      img.addEventListener('error', () => {
        if (!node.isConnected || !scope.active()) return;
        node.replaceWith(figure);
        element.src = src;
      }, {once:true});
      img.src = src;
      node.append(link);
    }
  }
  const inline = figure.closest('.quiz-embedded-image');
  if (inline) {
    inline.classList.remove('quiz-embedded-image');
    inline.style.removeProperty('width');
    inline.parentElement?.classList.remove('quiz-image-row');
  }
  figure.replaceWith(node);
  return true;
}

// Only the science paper's plain text reaches this allowlist. Keep the
// underlying text, including the digits, intact for selection and copying.
export function appendQuizText(box, text, scope) {
  if (!scope?.science || !globalThis.location?.pathname?.startsWith('/grade9/')) {
    box.append(document.createTextNode(text));
    return;
  }
  // No generic letter+digit rule. Gene names, A4, PM2.5, pH, plate numbers,
  // URLs and handwritten answers must not be interpreted as chemistry.
  const tokens = /(?<![A-Za-z0-9_./=])(?:C6H(?:12O6|₁₂O₆)|CO2|CH4|H2O|MnO2|NH4(?=⁺)|NO2|O[23]|N2|[XLRVAMIF][12]|[RVAIM]3|[VM]4|F[57])(?![A-Za-z0-9_/])/g;
  let start = 0;
  for (const match of text.matchAll(tokens)) {
    for (const digits of match[0].matchAll(/\d+/g)) {
      const pos = match.index + digits.index;
      const sub = document.createElement('sub');
      sub.textContent = digits[0];
      box.append(document.createTextNode(text.slice(start,pos)),sub);
      start = pos + digits[0].length;
    }
  }
  box.append(document.createTextNode(text.slice(start)));
}
