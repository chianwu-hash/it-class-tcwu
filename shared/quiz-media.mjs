let resolveMedia = null;
export const isSavedMedia = url => /^https:\/\/quiz-media\.invalid\/[0-9a-f-]{36}\/[0-9a-f]{64}$/.test(url);
export function configureQuizMedia(resolver) { resolveMedia = resolver; }
export async function resolveQuizMedia(url) {
  if (!isSavedMedia(url)) return url;
  if (!resolveMedia) throw new Error('媒體服務尚未就緒。');
  const resolver = resolveMedia; // Capture the resolver before awaiting/retrying.
  try {return await resolver(url);}catch(error){
    // Only retry this read on a transient service/network failure. Never replay writes
    // or retry an expired/changed login; the transport rechecks identity each time.
    if(!['media_unavailable','service_unavailable'].includes(error.code)&&!/^(連線逾時|網路中斷)/.test(error.message))throw error;
    await new Promise(resolve=>setTimeout(resolve,600));
    return resolver(url);
  }
}

const imageResolvers = new WeakMap();
const playingAudio = new WeakMap();
export function bindQuizMedia(element, scope) {
  imageResolvers.set(element, scope);
  if(element.tagName==='AUDIO')element.addEventListener('play',()=>{
    if(!scope.active()){element.pause();return;}
    const previous=playingAudio.get(element.ownerDocument)?.deref();
    if(previous&&previous!==element)previous.pause();
    playingAudio.set(element.ownerDocument,new WeakRef(element));
  });
}
export function resolveQuizImage(image) {
  const url=image.dataset.quizMediaUrl || image.currentSrc || image.src;
  return imageResolvers.has(image) ? imageResolvers.get(image).resolve(url) : resolveQuizMedia(url);
}

// Memory only. Scope identity is immutable; a disposed view can never publish a ticket.
export function createMediaScope({context, read, valid=()=>true, ttl=45000, concurrency=3, maxEntries=64, now=Date.now}) {
  if(!Number.isInteger(maxEntries)||maxEntries<1||maxEntries>256)throw new Error('invalid_media_cache_limit');
  const identity=Object.freeze({...context}), cache=new Map(), pending=new Map(), jobs=[];
  let alive=true, running=0, observer;
  const active=()=>alive&&valid(identity);
  const expired=()=>Object.assign(new Error('登入身分或題目已變更。'),{code:'media_context_changed'});
  const pump=()=>{while(active()&&running<concurrency&&jobs.length){const job=jobs.shift();running++;Promise.resolve().then(()=>{if(!active())throw expired();return read(job.url,identity);}).then(job.resolve,job.reject).finally(()=>{running--;pump();});}};
  const resolve=async url=>{
    if(!active())throw expired();if(!isSavedMedia(url))return url;
    const hit=cache.get(url);if(hit&&hit.until>now()){cache.delete(url);cache.set(url,hit);return hit.url;}
    if(hit)cache.delete(url);
    if(pending.has(url))return pending.get(url);
    const started=now();
    const promise=new Promise((resolve,reject)=>{jobs.push({url,resolve,reject});pump();}).then(value=>{
      if(!active())throw expired();
      const result=typeof value==='string'?{url:value}:value;
      // Start TTL at request start so queue/network time never extends capability life.
      const until=Math.min(started+ttl,result.expires_at ? Date.parse(result.expires_at)-10000 : Infinity);
      if(until>now()){
        for(const [key,entry] of cache)if(entry.until<=now())cache.delete(key);
        cache.set(url,{url:result.url,until});
        while(cache.size>maxEntries)cache.delete(cache.keys().next().value);
      }return result.url;
    }).finally(()=>pending.delete(url));
    pending.set(url,promise);return promise;
  };
  const callbacks=new Map(),audio=new Set();
  return {context:identity,active,resolve,
    bindAudio(element){
      if(audio.has(element))return;
      audio.add(element);
      element.addEventListener('play',()=>{
        if(!active()){element.pause();return;}
        for(const other of audio)if(other!==element)other.pause();
      });
    },
    observe(element,begin){
      if(typeof IntersectionObserver==='undefined'){queueMicrotask(()=>{if(active()&&element.isConnected)begin();});return;}
      observer??=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){const fn=callbacks.get(e.target);callbacks.delete(e.target);observer.unobserve(e.target);if(active())fn?.();}},{rootMargin:'100px'});
      callbacks.set(element,begin);observer.observe(element);
    },
    dispose(){alive=false;for(const element of audio){element.pause();element.removeAttribute('src');element.load();}audio.clear();cache.clear();observer?.disconnect();callbacks.clear();for(const job of jobs.splice(0))job.reject(expired());},
  };
}

// In-memory page bytes only. The caller must resolve a currently authorized URL
// before every call, including hits; this cache grants no media access itself.
export function createPageImageCache({maxEntries=8,maxBytes=8388608,ttl=30000,now=Date.now,fetcher=(...args)=>fetch(...args),createUrl=blob=>URL.createObjectURL(blob),revokeUrl=url=>URL.revokeObjectURL(url)}={}){
  if(!Number.isInteger(maxEntries)||maxEntries<1||!Number.isInteger(maxBytes)||maxBytes<1||!Number.isFinite(ttl)||ttl<0)throw Error('invalid_page_cache_limit');
  const entries=new Map(),pending=new Map();let bytes=0,epoch=0,alive=true;
  const remove=key=>{const entry=entries.get(key);if(entry){entries.delete(key);bytes-=entry.bytes;revokeUrl(entry.url);}};
  const stale=()=>Object.assign(new Error('教材閱讀情境已變更。'),{code:'media_context_changed'});
  const clear=()=>{epoch++;for(const key of entries.keys())remove(key);pending.clear();};
  return {
    async resolve(key,source,{refresh=false,signal}={}){
      if(!alive)throw stale();
      if(refresh)remove(key);
      const hit=entries.get(key);
      if(hit&&hit.until>now()){entries.delete(key);entries.set(key,hit);return hit.url;}
      if(hit)remove(key);
      if(pending.has(key))return pending.get(key);
      const generation=epoch,started=now();
      const request=(async()=>{
        const response=await fetcher(source,{credentials:'omit',cache:'no-store',signal});
        if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw Error('textbook_image_unavailable');
        const blob=await response.blob();
        if(!alive||generation!==epoch)throw stale();
        if(!blob.size||blob.size>maxBytes)throw Error('textbook_image_too_large');
        for(const [id,entry] of entries)if(entry.until<=now())remove(id);
        const url=createUrl(blob);entries.set(key,{url,bytes:blob.size,until:started+ttl});bytes+=blob.size;
        while(entries.size>maxEntries||bytes>maxBytes)remove(entries.keys().next().value);
        return url;
      })();
      pending.set(key,request);
      try{return await request;}finally{if(pending.get(key)===request)pending.delete(key);}
    },clear,dispose(){alive=false;clear();}
  };
}
