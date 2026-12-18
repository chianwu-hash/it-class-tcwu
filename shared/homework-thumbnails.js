// Thumbnails are private, immutable derivatives. Originals remain in Drive.
const PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69';
const PDFJS_URL = `${PDFJS_BASE}/build/pdf.min.mjs`;
const PDFJS_WORKER = `${PDFJS_BASE}/build/pdf.worker.min.mjs`;
let pdfjsPromise = null;

async function loadPdfjs() {
 if (!pdfjsPromise) {
  pdfjsPromise = (async () => {
   const [lib, workerRes] = await Promise.all([import(PDFJS_URL), fetch(PDFJS_WORKER)]);
   if (!workerRes.ok) throw Error('無法載入 PDF 處理元件');
   const workerBlobUrl = URL.createObjectURL(new Blob([await workerRes.text()], { type: 'text/javascript' }));
   if (lib.GlobalWorkerOptions) lib.GlobalWorkerOptions.workerSrc = workerBlobUrl;
   return lib;
  })().catch(err => { pdfjsPromise = null; throw err; });
 }
 return pdfjsPromise;
}

async function encodeJpegLimit(canvas) {
 for (const quality of [.8, .65, .45, .3, .2]) {
  const b = await new Promise(r => canvas.toBlob(r, 'image/jpeg', quality));
  if (b && b.size <= 65536) return b;
 }
 throw Error('縮圖超過大小限制');
}

async function makePdfThumbnail(file) {
 const pdfjs = await loadPdfjs();
 const data = new Uint8Array(await file.arrayBuffer());
 const task = pdfjs.getDocument({
  data,
  cMapUrl: `${PDFJS_BASE}/cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${PDFJS_BASE}/standard_fonts/`
 });
 const pdf = await task.promise;
 try {
  const totalPages = pdf.numPages;
  const pageCount = Math.min(4, totalPages);
  const rendered = [];
  for (let i = 1; i <= pageCount; i++) {
   const page = await pdf.getPage(i);
   const base = page.getViewport({ scale: 1 });
   let targetW = 640, targetH = 456;
   if (pageCount >= 3) {
    targetW = 316; targetH = 224;
   } else if (pageCount === 2) {
    targetW = base.height > base.width ? 316 : 640;
    targetH = base.width >= base.height ? 224 : 456;
   }
   const scale = Math.min(targetW / base.width, targetH / base.height, 1.5);
   const viewport = page.getViewport({ scale });
   const c = document.createElement('canvas');
   c.width = Math.max(1, Math.round(viewport.width));
   c.height = Math.max(1, Math.round(viewport.height));
   const ctx = c.getContext('2d');
   ctx.fillStyle = '#fff';
   ctx.fillRect(0, 0, c.width, c.height);
   await page.render({ canvasContext: ctx, viewport }).promise;
   rendered.push(c);
  }
  if (rendered.length === 1) return encodeJpegLimit(rendered[0]);
  const gap = 8;
  const out = document.createElement('canvas');
  let ctx;
  if (rendered.length === 2) {
   const [p1, p2] = rendered;
   const sideBySide = p1.height > p1.width;
   if (sideBySide) {
    out.width = p1.width + p2.width + gap;
    out.height = Math.max(p1.height, p2.height);
    ctx = out.getContext('2d');
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(p1, 0, Math.round((out.height - p1.height) / 2));
    ctx.drawImage(p2, p1.width + gap, Math.round((out.height - p2.height) / 2));
   } else {
    out.width = Math.max(p1.width, p2.width);
    out.height = p1.height + p2.height + gap;
    ctx = out.getContext('2d');
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(p1, Math.round((out.width - p1.width) / 2), 0);
    ctx.drawImage(p2, Math.round((out.width - p2.width) / 2), p1.height + gap);
   }
  } else {
   const cellW = Math.max(...rendered.map(c => c.width));
   const cellH = Math.max(...rendered.map(c => c.height));
   out.width = cellW * 2 + gap;
   out.height = cellH * 2 + gap;
   ctx = out.getContext('2d');
   ctx.fillStyle = '#e2e8f0';
   ctx.fillRect(0, 0, out.width, out.height);
   rendered.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = col * (cellW + gap) + Math.round((cellW - c.width) / 2);
    const y = row * (cellH + gap) + Math.round((cellH - c.height) / 2);
    ctx.drawImage(c, x, y);
   });
   if (totalPages > 4) {
    const badge = `+${totalPages - 4} 頁`;
    ctx.font = 'bold 20px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    const tw = Math.ceil(ctx.measureText(badge).width);
    const bw = tw + 22, bh = 32;
    const bx = out.width - bw - 10, by = out.height - bh - 10;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, bx + 11, by + bh / 2 + 1);
   }
  }
  return encodeJpegLimit(out);
 } finally {
  await pdf.destroy?.().catch(() => {});
 }
}

export async function renderPdfPreview(file) {
 const pdfjs = await loadPdfjs();
 const data = new Uint8Array(await file.arrayBuffer());
 const task = pdfjs.getDocument({
  data,
  cMapUrl: `${PDFJS_BASE}/cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${PDFJS_BASE}/standard_fonts/`
 });
 const pdf = await task.promise;
 try {
  const totalPages = pdf.numPages;
  const pageCount = Math.min(10, totalPages);
  const rendered = [];
  for (let i = 1; i <= pageCount; i++) {
   const page = await pdf.getPage(i);
   const base = page.getViewport({ scale: 1 });
   const targetW = base.width >= base.height ? 1600 : 1200;
   const scale = Math.min(targetW / base.width, 2.5);
   const viewport = page.getViewport({ scale });
   const c = document.createElement('canvas');
   c.width = Math.max(1, Math.round(viewport.width));
   c.height = Math.max(1, Math.round(viewport.height));
   const ctx = c.getContext('2d');
   ctx.fillStyle = '#fff';
   ctx.fillRect(0, 0, c.width, c.height);
   await page.render({ canvasContext: ctx, viewport }).promise;
   rendered.push(c);
  }
  const gap = 14;
  const out = document.createElement('canvas');
  out.width = Math.max(...rendered.map(c => c.width));
  out.height = rendered.reduce((sum, c) => sum + c.height, 0) + gap * (rendered.length - 1);
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#dce4da';
  ctx.fillRect(0, 0, out.width, out.height);
  let y = 0;
  for (const c of rendered) {
   ctx.drawImage(c, Math.round((out.width - c.width) / 2), y);
   y += c.height + gap;
  }
  const blob = await new Promise(r => out.toBlob(r, 'image/jpeg', 0.9));
  if (!blob) throw Error('無法產生 PDF 預覽');
  return blob;
 } finally {
  await pdf.destroy?.().catch(() => {});
 }
}

export async function makeHomeworkThumbnail(file) {
 if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '')) return makePdfThumbnail(file);
 if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw Error('不支援此縮圖格式');
 const url=URL.createObjectURL(file),image=new Image();
 try {
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('縮圖處理逾時')),15000);image.onload=()=>{clearTimeout(timer);resolve()};image.onerror=()=>{clearTimeout(timer);reject(Error('無法讀取圖片'))};image.src=url});
  const scale=Math.min(1,640/image.naturalWidth,640/image.naturalHeight),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return encodeJpegLimit(canvas);
 }finally{URL.revokeObjectURL(url)}
}

export async function thumbnailStorageRequest(base,headers,action,data) {
 const root=`${base}/storage/v1`,bucket='homework-thumbnails';
 const path=id=>`${data.assignment_id}/${id}.jpg`;
 if(action==='thumbnail_urls') {
  const ids=[...new Set(data.upload_ids)].slice(0,100);
  const r=await fetch(`${root}/object/sign/${bucket}`,{method:'POST',headers:{...headers,'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),body:JSON.stringify({paths:ids.map(path),expiresIn:300})});
  if(!r.ok)throw Error('縮圖讀取暫時失敗');const rows=await r.json();
  const urls={};for(const row of rows){const id=ids.find(id=>path(id)===row.path);if(id&&row.signedURL)urls[id]=`${root}${row.signedURL}`;}return {urls};
 }
 if(!data.file||data.file.type!=='image/jpeg'||data.file.size>65536)throw Error('縮圖格式或大小不符');
 const r=await fetch(`${root}/object/${bucket}/${path(data.upload_id)}`,{method:'POST',headers:{...headers,'Content-Type':'image/jpeg','x-upsert':'false','cache-control':'max-age=3600'},body:data.file,signal:AbortSignal.timeout(15000)});
 if(!r.ok){const error=await r.json().catch(()=>({}));if(r.status!==409&&error.error!=='Duplicate')throw Error('縮圖儲存暫時失敗');}
 return {ok:true};
}
