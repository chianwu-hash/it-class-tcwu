import test from 'node:test';
import assert from 'node:assert/strict';
import {createMediaScope,createPageImageCache} from '../../shared/quiz-media.mjs';
const url=n=>'https://quiz-media.invalid/00000000-0000-4000-8000-000000000001/'+String(n).padStart(64,'0');
test('長時間翻閱仍受快取上限與期限限制，常用頁重用；離開身分後拒絕舊快取',async()=>{
 let clock=100,active=true;const calls=[];
 const scope=createMediaScope({context:{attempt:'one'},now:()=>clock,valid:()=>active,maxEntries:2,ttl:1000,read:async value=>{calls.push(value);return {url:'signed:'+value};}});
 await scope.resolve(url(1));await scope.resolve(url(2));await scope.resolve(url(1));await scope.resolve(url(3));
 assert.equal(calls.length,3);
 await scope.resolve(url(1));assert.equal(calls.length,3);
 await scope.resolve(url(2));assert.equal(calls.length,4);
 clock=1200;await scope.resolve(url(2));assert.equal(calls.length,5);
 active=false;await assert.rejects(scope.resolve(url(2)),e=>e.code==='media_context_changed');assert.equal(calls.length,5);
 scope.dispose();
});
test('教材影像按需載入、合併請求，限制頁數與位元組；換情境及到期釋放快取',async()=>{
 let clock=0,loads=0,created=0;const revoked=[];
 const cache=createPageImageCache({maxEntries:2,maxBytes:6,ttl:10,now:()=>clock,
  fetcher:async()=>{loads++;return new Response(new Blob(['abc'],{type:'image/webp'}));},
  createUrl:()=> 'blob:test-'+(++created),revokeUrl:url=>revoked.push(url)});
 assert.equal(loads,0);
 const first=await Promise.all([cache.resolve('a','signed:a'),cache.resolve('a','signed:a')]);
 assert.equal(first[0],first[1]);assert.equal(loads,1);
 await cache.resolve('b','signed:b');await cache.resolve('a','signed:a');await cache.resolve('c','signed:c');
 assert.deepEqual(revoked,['blob:test-2']);assert.equal(loads,3);
 clock=20;await cache.resolve('a','new-signed:a');assert.equal(loads,4);assert.ok(revoked.includes(first[0]));
 cache.clear();assert.equal(revoked.length,4);
 cache.dispose();await assert.rejects(cache.resolve('a','signed:a'),e=>e.code==='media_context_changed');
});
test('登出時尚未完成的教材取圖不得留下可用blob URL',async()=>{
 let finish,created=0;
 const cache=createPageImageCache({fetcher:()=>new Promise(resolve=>finish=resolve),createUrl:()=>{created++;return 'blob:stale';}});
 const request=cache.resolve('attempt-a','signed:a');cache.dispose();
 finish(new Response(new Blob(['image'],{type:'image/webp'})));
 await assert.rejects(request,e=>e.code==='media_context_changed');assert.equal(created,0);
});
