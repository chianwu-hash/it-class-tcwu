import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createQuizDb,quizCall,studentId} from '../lib/quiz-local-db.mjs';
import {newQuestion,content,validateDocument} from '../../shared/quiz-document.mjs';
import {readQuizStudy} from '../../shared/quiz-study-data.mjs';

test('新自組教冊精確頁ID、重複印刷頁、舊來源、混合來源、媒體隔離與回滾',async()=>{
 const db=await createQuizDb(undefined,{batch2:true,batch3:true,batch4:true});
 try{
  for(const file of ['quiz-past-exams.sql','quiz-study.sql','quiz-pool-study.sql'])await db.exec(await readFile('supabase/'+file,'utf8'));
  const oldReader=await readFile('supabase/quiz-study-whole-book-rollback.sql','utf8');
  await db.exec(oldReader.match(/CREATE OR REPLACE FUNCTION public\.quiz_study_payload\([\s\S]*?end\$function\$;/)[0]);
  await db.exec(await readFile('supabase/quiz-study-whole-book.sql','utf8'));
  const snapshot=await readFile('supabase/production-snapshot/functions.sql','utf8');
  await db.exec('alter table public.quiz_sessions add column if not exists library_visible boolean not null default false');
  await db.exec(snapshot.match(/CREATE OR REPLACE FUNCTION public\.quiz_valid_content\([\s\S]*?end \$function\$;/i)[0]);
  const inline=await readFile('supabase/quiz-publisher-inline-media.sql','utf8');
  await db.exec(inline);await db.exec(inline);
  const rich=n=>({text:'合成公式',media:Array.from({length:n},(_,i)=>({kind:'image',url:'https://example.invalid/formula-'+i+'.png',alt:'合成公式'})),layout:[{type:'paragraph',runs:Array.from({length:n},(_,i)=>({type:'image',media_index:i,width:40}))}]});
  for(const n of [8,9,32,33]){
   const c=rich(n),q=newQuestion();q.prompt=c;
   const doc={schema:1,title:'合成公式',catalog:{},blocks:[{id:'b',material:content(),questions:[q]}]};
   if(n<=32)validateDocument(doc);else assert.throws(()=>validateDocument(doc));
   assert.equal((await db.query('select public.quiz_valid_content($1) result',[c])).rows[0].result,n<=32);
  }
  const table={...rich(9),layout:[{type:'table',rows:[[rich(9).layout[0].runs]]}]};
  validateDocument({schema:1,title:'表格',catalog:{},blocks:[{id:'b',material:content(),questions:[{...newQuestion(),prompt:table}]}]});
  assert.equal((await db.query('select public.quiz_valid_content($1) result',[table])).rows[0].result,true);
  for(const bad of [{...rich(9),layout:undefined},{...rich(9),layout:[{type:'paragraph',runs:rich(8).layout[0].runs}]},{...rich(9),media:rich(9).media.map((m,i)=>i?m:{...m,kind:'audio'})}]){
   assert.throws(()=>validateDocument({schema:1,title:'不合法',catalog:{},blocks:[{id:'b',material:content(),questions:[{...newQuestion(),prompt:bad}]}]}));
   assert.equal((await db.query('select public.quiz_valid_content($1) result',[bad])).rows[0].result,false);
  }
  await db.exec(snapshot.match(/CREATE OR REPLACE FUNCTION public\.quiz_bind_composed_study\(\)[\s\S]*?(?=\r?\nrevoke all)/)[0]);
  const migration=await readFile('supabase/quiz-pool-study-page-ids.sql','utf8');
  await db.exec(migration);
  await db.exec(migration);
  const [firstBook,secondBook]=[randomUUID(),randomUUID()];
  for(const [book,numbers] of [[firstBook,[109,109,110]],[secondBook,[10,11,12]]]){
   await db.query("insert into public.quiz_textbooks(id,grade,school_year,semester,title,source_sha256) values($1,6,115,1,'合成教冊',$2)",[book,book.replaceAll('-','').repeat(2)]);
   for(let i=0;i<3;i++)await db.query("insert into public.quiz_textbook_pages(book_id,id,printed_pages,sequence,sha256,bytes,provenance) values($1,$2,$3,$4,$5,100,$6)",[book,'page-'+i,[numbers[i]],String(i),String(i+1).repeat(64),{reader:{contract:'whole-book-v2',ordinal:i+1,label:book===firstBook&&i<2?'109-'+(i+1):String(numbers[i]),section:'合成章節'}}]);
   await db.query('update public.quiz_textbooks set enabled=true where id=$1',[book]);
  }
  let sequence=0;
  async function createCourse(mode){
   const course='synthetic-'+mode,questions=[];
   await db.query('insert into public.quiz_courses values($1,6,$2,true)',[course,{subject:'自然',volume:'6年級上學期',units:{1:'合成單元'}}]);
   for(let i=0;i<5;i++){
    const q=newQuestion();q.id='guide_test_'+sequence++;q.prompt=content('合成教冊題 '+i);questions.push(q);
    const exact=mode==='exact'||mode==='mixed'&&i===0;
    const book=mode==='mixed'&&i>1?secondBook:firstBook;
    const page=book===firstBook?109:10;
    await db.query("insert into public.quiz_question_pool values($1,$1,$1,'[1]','unmapped','未配題',0,'v1',true,$2,'{}',true)",[q.id,q]);
    await db.query('insert into public.quiz_pool_membership values($1,$2,false)',[q.id,course]);
    await db.query("insert into public.quiz_pool_study_sources(question_id,course_id,question,book_id,primary_page,reference_pages,student_explanation,teacher_notes,provenance,enabled,primary_page_id,reference_page_ids) values($1,$2,$3,$4,$5,$6,'合成固定解析',$7,'{}',true,$8,$9)",[q.id,course,q,book,page,[page],{explanation_origin:'publisher'},exact?'page-1':null,exact?['page-1']:[]]);
   }
   const request={kind:'self',course_id:course,units:[1],count:5,difficulty:'medium',request_id:randomUUID()};
   const made=await db.transaction(async tx=>{
    await tx.query("select set_config('quiz.test_uid',$1,true)",[studentId(1)]);await tx.exec('set local role authenticated');
    return(await tx.query('select public.quiz_compose($1) result',[request])).rows[0].result;
   });
   return {questions,made,snapshot:await quizCall(db,studentId(1),'join',{session_id:made.session_id})};
  }
  const exact=await createCourse('exact');
  assert.equal(exact.snapshot.study.schema,2);
  assert.equal(exact.snapshot.study.pages.length,3);
  for(const q of exact.questions)assert.equal(readQuizStudy(exact.snapshot,'normal').references[q.id].primaryId,'page-1');
  const exactItems=(await db.query('select i.* from public.quiz_study_items i join public.quiz_study_packages p on p.id=i.package_id where p.version_id=$1',[exact.snapshot.version_id])).rows;
  assert.ok(exactItems.every(i=>i.primary_page===null&&i.primary_page_id==='page-1'&&i.origin==='publisher'));
  const legacy=await createCourse('legacy');
  assert.equal(legacy.snapshot.study.schema,1);
  const legacyItems=(await db.query('select i.* from public.quiz_study_items i join public.quiz_study_packages p on p.id=i.package_id where p.version_id=$1',[legacy.snapshot.version_id])).rows;
  assert.ok(legacyItems.every(i=>i.primary_page===109&&i.primary_page_id===null&&i.origin==='ai'));
  const mixed=await createCourse('mixed');
  assert.equal(mixed.snapshot.study.schema,2);
  const linked=readQuizStudy(mixed.snapshot,'normal').references;
  assert.equal(linked[mixed.questions[0].id].primaryId,'page-1');
  assert.equal(linked[mixed.questions[1].id],undefined);
  for(const q of mixed.questions.slice(2))assert.equal(linked[q.id].primaryId,'page-0');
  const mediaArgs=['normal',exact.snapshot.attempt_id,exact.snapshot.version_id,exact.snapshot.study.pages[1].url];
  const allowed=await db.transaction(async tx=>{
   await tx.query("select set_config('quiz.test_uid',$1,true)",[studentId(1)]);
   await tx.exec('set local role authenticated');
   return (await tx.query('select public.quiz_textbook_media_access($1,$2,$3,$4) result',mediaArgs)).rows[0].result;
  });
  assert.ok(allowed);
  await assert.rejects(db.transaction(async tx=>{
   await tx.query("select set_config('quiz.test_uid',$1,true)",[studentId(2)]);
   await tx.exec('set local role authenticated');
   await tx.query('select public.quiz_textbook_media_access($1,$2,$3,$4)',mediaArgs);
  }),/study_access_denied|attempt_unavailable/);
  const rollback=await readFile('supabase/quiz-pool-study-page-ids-rollback.sql','utf8');
  await assert.rejects(db.exec(rollback),/DISABLE_EXACT_PAGE_SOURCES_BEFORE_ROLLBACK/);
  await db.exec('rollback;');
  await db.exec('update public.quiz_pool_study_sources set enabled=false where primary_page_id is not null');
  await db.exec(rollback);
  const resumed=await quizCall(db,studentId(1),'resume',{session_id:exact.made.session_id});
  assert.equal(resumed.study.packageId,exact.snapshot.study.packageId);
  assert.equal(readQuizStudy(resumed,'normal').references[exact.questions[0].id].primaryId,'page-1');
  const inlineRollback=await readFile('supabase/quiz-publisher-inline-media-rollback.sql','utf8');
  const large={...newQuestion(),id:'inline_rollback',prompt:rich(9)};
  await db.query("insert into public.quiz_question_pool values($1,$1,$1,'[1]','unmapped','未配題',0,'v1',true,$2,'{}',true)",[large.id,large]);
  await db.query("insert into public.quiz_pool_study_sources(question_id,course_id,question,book_id,primary_page,reference_pages,student_explanation,teacher_notes,provenance,enabled) values($1,'synthetic-exact',$2,$3,109,'{109}','解析','{}','{}',true)",[large.id,large,firstBook]);
  await assert.rejects(db.exec(inlineRollback),/DISABLE_INLINE_MEDIA_SOURCES_BEFORE_ROLLBACK/);await db.exec('rollback;');
  await db.query('update public.quiz_pool_study_sources set enabled=false where question_id=$1',[large.id]);
  const bank=randomUUID(),version=randomUUID(),session=randomUUID(),doc={schema:1,title:'公式卷',catalog:{},blocks:[{id:'b',material:content(),questions:[large]}]};
  await db.query('insert into public.quiz_banks(id,owner_id,draft) values($1,$2,$3)',[bank,studentId(1),doc]);
  await db.query('insert into public.quiz_versions(id,bank_id,revision,document) values($1,$2,1,$3)',[version,bank,doc]);
  await db.query("insert into public.quiz_sessions(id,owner_id,version_id,school_year,class_codes,reveal,shuffle_questions,shuffle_options,access_mode,status,library_visible) values($1,$2,$3,115,'[]','immediate',false,false,'practice','open',true)",[session,studentId(1),version]);
  await assert.rejects(db.exec(inlineRollback),/CLOSE_INLINE_MEDIA_TEACHER_SESSIONS_BEFORE_ROLLBACK/);await db.exec('rollback;');
  await db.query("update public.quiz_sessions set status='closed',library_visible=false where id=$1",[session]);
  await db.exec(inlineRollback);
  assert.equal((await db.query('select public.quiz_valid_content($1) result',[rich(9)])).rows[0].result,false);
  assert.equal((await db.query('select public.quiz_valid_content($1) result',[rich(8)])).rows[0].result,true);
 }finally{await db.close();}
});
