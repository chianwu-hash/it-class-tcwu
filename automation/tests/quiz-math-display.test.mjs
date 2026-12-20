import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite, studentId} from '../lib/quiz-local-db.mjs';
import {createMathLookup,attemptMathLookup,appendQuizText} from '../../shared/quiz-math-display.mjs';

const img = n => ({kind:'image',alt:'書商原圖',url:'https://quiz-media.invalid/'+studentId(8)+'/'+String(n).padStart(64,'0')});
const source = img(1).url, alias = 'https://partner-media.invalid/'+'f'.repeat(64);

test('同畫面合併請求、圖片去重、兩種網址、略過已有裁切和音訊', async () => {
  const calls=[];
  const get=createMathLookup(async urls=>{
    calls.push(urls);
    return Object.fromEntries(urls.map(u=>[u,{text:'$x$'}]));
  },()=>true);
  assert.equal(get({...img(3),viewBox:{}}),null);
  assert.equal(get({...img(3),kind:'audio'}),null);
  assert.equal(get({...img(3),url:'https://example.org'}),null);
  const data=await Promise.all([get(img(1)),get({...img(2),url:alias}),...Array.from({length:28},(_,i)=>get(img(i)))]);
  assert.ok(data.every(x=>x.text==='$x$'));
  assert.deepEqual(calls.map(x=>x.length),[24,5]);
  assert.equal(get(img(1)),get(img(1)));
  assert.equal(attemptMathLookup({},null,'id').math,undefined);
});

test('連線異常可重試，過期畫面不更新', async () => {
  let count=0,active=true;
  const get=createMathLookup(async()=>{
    if (!count++) throw Error('offline');
    if(count===3)active=false;
    return {[source]:{text:'$x$'},[img(2).url]:{text:'$y$'}};
  },()=>active);
  assert.equal(await get(img(1)),null);
  assert.equal((await get(img(1))).text,'$x$');
  assert.equal(await get(img(2)),null);
  assert.equal(get(img(1)),null);
});

test('私有對照只在同一原圖已授權時讀取，未啟用、匿名、跨作答及非隊員無法取得', async () => {
  const db=new PGlite(), attempt=studentId(1), room=studentId(2), other=studentId(3);
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth; create schema partner_pilot;
      create function auth.uid() returns uuid language sql as $$select '${studentId(9)}'::uuid$$;
      create table public.quiz_media_assets(url text primary key);
      create table partner_pilot.rooms(id uuid primary key,paper text);
      create table partner_pilot.media_map(paper_id text,hash text,source_url text);
      create function public.quiz_media_access(u text,a uuid) returns jsonb language plpgsql as $$
      begin if a<>'${attempt}' then raise exception 'media_unavailable'; end if;
      return jsonb_build_object('url',u,'path','secret'); end $$;
      create function public.quiz_partner_pilot_media_descriptor(r uuid,h text) returns jsonb language plpgsql as $$
      begin if r<>'${room}' then raise exception 'MEDIA_DENIED'; end if;
      return jsonb_build_object('url','${source}','path','secret'); end $$;
      insert into public.quiz_media_assets values ('${source}');
      insert into partner_pilot.rooms values ('${room}','a'),('${other}','a');
      insert into partner_pilot.media_map values ('a','${alias.slice(-64)}','${source}');
    `);
    await db.exec(await readFile(new URL('../../supabase/quiz-math-display.sql',import.meta.url),'utf8'));
    await db.query('insert into quiz_math_displays(url,presentation) values($1,$2)',[source,JSON.stringify({text:'$x$'})]);
    const run=async(a,r,urls)=>(await db.query('select public.quiz_math_display($1,$2,$3) as result',[a,r,urls])).rows[0].result;
    await db.exec('set role anon');
    await assert.rejects(run(attempt,null,[source]),/permission denied/);
    await db.exec('set role authenticated');
    await assert.rejects(db.query('select * from public.quiz_math_displays'),/permission denied/);
    assert.deepEqual(await run(attempt,null,[source]),{});
    await db.exec('reset role;update quiz_math_displays set enabled=true;set role authenticated');
    assert.deepEqual(await run(attempt,null,[source]),{[source]:{text:'$x$'}});
    assert.deepEqual(await run(other,null,[source]),{});
    assert.deepEqual(await run(null,other,[alias]),{});
    assert.deepEqual(await run(null,room,[alias]),{[alias]:{text:'$x$'}});
    await assert.rejects(run(attempt,room,[alias]),/media_unavailable/);
    await assert.rejects(run(attempt,null,Array(25).fill(source)),/media_unavailable/);
    await assert.rejects(run(attempt,null,[alias]),/media_unavailable/);
  } finally { await db.close(); }
});

test('自然科文字保留原始字串，只在九年級自然題目加下標', t => {
  const location=globalThis.location, doc=globalThis.document;
  t.after(()=>{
    if (location === undefined) delete globalThis.location; else globalThis.location=location;
    if (doc === undefined) delete globalThis.document; else globalThis.document=doc;
  });
  globalThis.document={createTextNode:textContent=>({textContent}),createElement:tag=>({tag})};
  const source='2 CO2、H2O、C6H12O6、MnO2、NH4⁺、F2、O₂、PM2.5、A4、A18、H1N1、FGFR3、pH3、https://example.org/A1';
  for (const [grade,science,expected] of [[9,true,['2','2','6','12','6','2','4','2']],[9,false,[]],[6,true,[]]]) {
    globalThis.location={pathname:'/grade'+grade+'/115-1/quiz.html'};
    const nodes=[];
    appendQuizText({append:(...items)=>nodes.push(...items)},source,{science});
    assert.equal(nodes.map(n=>n.textContent).join(''),source);
    assert.deepEqual(nodes.filter(n=>n.tag==='sub').map(n=>n.textContent),expected);
  }
});
