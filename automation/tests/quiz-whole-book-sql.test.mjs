import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createQuizDb,studentId,TEACHER,quizCall} from '../lib/quiz-local-db.mjs';
import {newDocument} from '../../shared/quiz-document.mjs';
import {readQuizStudy} from '../../shared/quiz-study-data.mjs';

test('整本教材真SQL：重複頁碼、章首頁、全量索引、既有版本、本人驗權及撤回',async()=>{
 const db=await createQuizDb(undefined,{batch2:true,batch3:true,batch4:true});
 try{
  await db.exec(await fs.readFile('supabase/quiz-past-exams.sql','utf8'));
  await db.exec(await fs.readFile('supabase/quiz-study.sql','utf8'));
  // The production snapshot advances after deployment; rollback retains the
  // exact pre-migration function needed to exercise the forward migration.
  const forward=await fs.readFile('supabase/quiz-study-whole-book.sql','utf8');
  const rollback=await fs.readFile('supabase/quiz-study-whole-book-rollback.sql','utf8');
  const baselineMd5=forward.match(/<>\s*'([a-f0-9]{32})'/)[1];
  const original=rollback.match(/CREATE OR REPLACE FUNCTION public\.quiz_study_payload\([\s\S]*?end\$function\$;/)[0];
  await db.exec(original);
  await db.exec(await fs.readFile('supabase/quiz-study-whole-book.sql','utf8'));
  const [book,bank,version,session,pack]=Array.from({length:5},randomUUID);
  const doc=newDocument();doc.catalog.volume='6年級上學期';const question=doc.blocks[0].questions[0];question.id='synthetic';
  await db.query('insert into public.quiz_banks(id,owner_id,draft) values($1,$2,$3)',[bank,TEACHER,doc]);
  await db.query('insert into public.quiz_versions(id,bank_id,revision,document) values($1,$2,1,$3)',[version,bank,doc]);
  await db.query("insert into public.quiz_sessions(id,owner_id,version_id,school_year,class_codes,reveal,shuffle_questions,shuffle_options) values($1,$2,$3,115,'[\"603\"]','immediate',false,false)",[session,TEACHER,version]);
  await db.query("insert into public.quiz_textbooks(id,grade,school_year,semester,title,source_sha256) values($1,6,115,1,'  合成整本教冊  ',$2)",[book,'f'.repeat(64)]);
  const pages=[{id:'lesson1-p36',number:[36],label:'36',section:'第一課'},{id:'lesson3-cover',number:[],label:'62-1',section:'第三課章首'},{id:'lesson3-p36',number:[36],label:'36',section:'第三課'}];
  for(const [index,page] of pages.entries())await db.query('insert into public.quiz_textbook_pages(book_id,id,printed_pages,sequence,sha256,bytes,provenance) values($1,$2,$3,$4,$5,100,$6)',
   [book,page.id,page.number,String(index+1),String(index+1).repeat(64),{reader:{contract:'whole-book-v2',ordinal:index+1,label:'  '+page.label+'  ',section:'  '+page.section+'  '},private_notes:'never disclose'}]);
  await assert.rejects(db.query("insert into public.quiz_textbook_pages(book_id,id,printed_pages,sequence,sha256,bytes) values($1,'invalid','{}','0',$2,100)",[book,'0'.repeat(64)]),/check constraint/);
  await db.query("insert into public.quiz_study_packages(id,kind,version_id,approved,provenance) values($1,'normal',$2,true,$3)",[pack,version,{readerContract:'whole-book-v2',bookPageCounts:{[book]:3}}]);
  await db.query("insert into public.quiz_study_items(package_id,question_id,book_id,primary_page_id,reference_page_ids,student_explanation,origin) values($1,'synthetic',$2,'lesson3-p36',array['lesson3-p36'],'固定解題說明','ai')",[pack,book]);
  await db.query('update public.quiz_textbooks set enabled=true where id=$1',[book]);
  await db.query('update public.quiz_study_packages set enabled=true where id=$1',[pack]);
  let result=await quizCall(db,studentId(1),'join',{session_id:session});
  assert.equal(result.study.schema,2);assert.equal(result.study.expectedPageCount,3);
  assert.deepEqual(result.study.pages.map(p=>p.id),pages.map(p=>p.id));
  assert.deepEqual(result.study.pages[1].printedPages,[]);assert.equal(result.study.pages[1].label,'62-1');
  assert.equal(result.study.pages[0].bookTitle,'合成整本教冊');assert.equal(result.study.pages[0].section,'第一課');
  assert.equal(result.study.references.synthetic.primaryId,'lesson3-p36');
  assert.deepEqual(result.study.explanations,{});assert.ok(!JSON.stringify(result.study).includes('private_notes'));
  assert.equal(readQuizStudy(result,'normal').references.synthetic.primaryId,'lesson3-p36');
  const access=async(uid,url)=>db.transaction(async tx=>{
   await tx.query("select set_config('quiz.test_uid',$1,true)",[uid]);await tx.exec('set local role authenticated');
   return(await tx.query("select public.quiz_textbook_media_access('normal',$1,$2,$3) r",[result.attempt_id,version,url])).rows[0].r;
  });
  assert.equal((await access(studentId(1),result.study.pages[1].url)).backend,'drive');
  await assert.rejects(access(studentId(2),result.study.pages[1].url),/attempt_unavailable/);
  await assert.rejects(access(studentId(1),result.study.pages[1].url.replace('2'.repeat(64),'9'.repeat(64))),/media_unavailable/);
  // Past papers use the same fixed publication, preserving their own attempt.
  await db.exec("alter table public.quiz_past_attempts add column acceptance_only boolean not null default false; create function public.quiz_past_acceptance_version(text) returns uuid language sql as $$select null::uuid$$;");
  const [pastVersion,pastAttempt,pastPack]=Array.from({length:3},randomUUID);
  const pd={groups:[{id:'g',kind:'short',fields:[{id:'f',label:'1',text:'合成題目',points:1}]}]};
  await db.query("insert into public.quiz_past_papers(id,owner_id,grade,school_year,semester,title) values('whole-book-synthetic',$1,6,115,1,'合成卷')",[TEACHER]);
  await db.query("insert into public.quiz_past_versions(id,paper_id,sha256,document,provenance) values($1,'whole-book-synthetic',$2,$3,'{}')",[pastVersion,'e'.repeat(64),pd]);
  await db.query("insert into public.quiz_past_attempts(id,paper_id,version_id,user_id,school_year,semester,start_request) values($1,'whole-book-synthetic',$2,$3,115,1,$4)",[pastAttempt,pastVersion,studentId(1),randomUUID()]);
  await db.query("insert into public.quiz_study_packages(id,kind,version_id,approved,provenance) values($1,'past',$2,true,$3)",[pastPack,pastVersion,{readerContract:'whole-book-v2',bookPageCounts:{[book]:3}}]);
  await db.query("insert into public.quiz_study_items(package_id,group_id,question_id,book_id,primary_page_id,reference_page_ids,origin) values($1,'g','f',$2,'lesson3-p36',array['lesson3-p36'],'ai')",[pastPack,book]);
  await db.query('update public.quiz_study_packages set enabled=true where id=$1',[pastPack]);
  const past=await db.transaction(async tx=>{await tx.query("select set_config('quiz.test_uid',$1,true)",[studentId(1)]);return(await tx.query('select public.quiz_past_snapshot($1) r',[pastAttempt])).rows[0].r;});
  assert.equal(past.study.schema,2);assert.equal(past.study.pages.length,3);
  assert.equal(readQuizStudy(past,'past').references.g.fields[0].pageId,'lesson3-p36');
  await db.query('update public.quiz_study_packages set enabled=false where id=$1',[pastPack]);
  // A complete publication is checked against its frozen expected count.
  const [badVersion,badSession,badPack]=Array.from({length:3},randomUUID);
  await db.query('insert into public.quiz_versions(id,bank_id,revision,document) values($1,$2,2,$3)',[badVersion,bank,doc]);
  await db.query("insert into public.quiz_sessions(id,owner_id,version_id,school_year,class_codes,reveal,shuffle_questions,shuffle_options) values($1,$2,$3,115,'[\"603\"]','immediate',false,false)",[badSession,TEACHER,badVersion]);
  await db.query("insert into public.quiz_study_packages(id,kind,version_id,approved,provenance) values($1,'normal',$2,true,$3)",[badPack,badVersion,{readerContract:'whole-book-v2',bookPageCounts:{[book]:4}}]);
  await db.query("insert into public.quiz_study_items(package_id,question_id,book_id,primary_page_id,reference_page_ids,student_explanation,origin) values($1,'synthetic',$2,'lesson3-p36',array['lesson3-p36'],'教材故障時仍保留的解析','ai')",[badPack,book]);
  await db.query('update public.quiz_study_packages set enabled=true where id=$1',[badPack]);
  const unavailable=await quizCall(db,studentId(1),'join',{session_id:badSession});
  assert.deepEqual(unavailable.study.pages,[]);assert.deepEqual(unavailable.study.references,{});
  const saved=await quizCall(db,studentId(1),'submit',{session_id:badSession,question_id:question.id,request_id:randomUUID(),response:question.answer.option_id});
  assert.equal(saved.study.explanations.synthetic.text,'教材故障時仍保留的解析');
  assert.equal((await db.query('select count(*) n from public.quiz_answers where attempt_id=$1',[unavailable.attempt_id])).rows[0].n,1);
  await db.query('update public.quiz_study_packages set enabled=false where id=$1',[badPack]);
  for(const [variantIndex,variant] of [{order:[1,2,4],title:'合成跳頁冊',grade:6},{order:[1,2,3],title:'x'.repeat(161),grade:6},{order:[1,2,3],title:'合成年級不符冊',grade:9}].entries()){
   const [variantBook,variantVersion,variantSession,variantPack]=Array.from({length:4},randomUUID);
   await db.query('insert into public.quiz_textbooks(id,grade,school_year,semester,title,source_sha256) values($1,$2,115,1,$3,$4)',[variantBook,variant.grade,variant.title,'a'.repeat(64)]);
   for(const [i,page] of pages.entries())await db.query('insert into public.quiz_textbook_pages(book_id,id,printed_pages,sequence,sha256,bytes,provenance) values($1,$2,$3,$4,$5,100,$6)',[variantBook,page.id,page.number,String(i+1),String(i+1).repeat(64),{reader:{contract:'whole-book-v2',ordinal:variant.order[i],label:page.label,section:page.section}}]);
   await db.query('insert into public.quiz_versions(id,bank_id,revision,document) values($1,$2,$3,$4)',[variantVersion,bank,3+variantIndex,doc]);
   await db.query("insert into public.quiz_sessions(id,owner_id,version_id,school_year,class_codes,reveal,shuffle_questions,shuffle_options) values($1,$2,$3,115,'[\"603\"]','immediate',false,false)",[variantSession,TEACHER,variantVersion]);
   await db.query("insert into public.quiz_study_packages(id,kind,version_id,approved,provenance) values($1,'normal',$2,true,$3)",[variantPack,variantVersion,{readerContract:'whole-book-v2',bookPageCounts:{[variantBook]:3}}]);
   await db.query("insert into public.quiz_study_items(package_id,question_id,book_id,primary_page_id,reference_page_ids,student_explanation,origin) values($1,'synthetic',$2,'lesson3-p36',array['lesson3-p36'],'資料錯誤不阻擋作答','ai')",[variantPack,variantBook]);
   await db.query('update public.quiz_textbooks set enabled=true where id=$1',[variantBook]);await db.query('update public.quiz_study_packages set enabled=true where id=$1',[variantPack]);
   const joined=await quizCall(db,studentId(1),'join',{session_id:variantSession});assert.deepEqual(joined.study.pages,[]);
   const stored=await quizCall(db,studentId(1),'submit',{session_id:variantSession,question_id:question.id,request_id:randomUUID(),response:question.answer.option_id});
   assert.equal(stored.study.explanations.synthetic.text,'資料錯誤不阻擋作答');
   assert.equal((await db.query('select count(*) n from public.quiz_answers where attempt_id=$1',[joined.attempt_id])).rows[0].n,1);
   await db.query('update public.quiz_study_packages set enabled=false where id=$1',[variantPack]);
  }
  const waiting=await quizCall(db,studentId(3),'join',{session_id:session});
  await db.query('update public.quiz_textbooks set enabled=false where id=$1',[book]);
  const offline=await quizCall(db,studentId(3),'submit',{session_id:session,question_id:question.id,request_id:randomUUID(),response:question.answer.option_id});
  assert.deepEqual(offline.study.pages,[]);assert.equal(offline.study.explanations.synthetic.text,'固定解題說明');
  assert.equal((await db.query('select count(*) n from public.quiz_answers where attempt_id=$1',[waiting.attempt_id])).rows[0].n,1);
  await db.query('update public.quiz_textbooks set enabled=true where id=$1',[book]);
  await assert.rejects(db.exec(await fs.readFile('supabase/quiz-study-whole-book-rollback.sql','utf8')),/disable_whole_book_packages_before_rollback/);
  await db.exec('rollback');
  result=await quizCall(db,studentId(1),'submit',{session_id:session,question_id:question.id,request_id:randomUUID(),response:question.answer.option_id});
  assert.equal(result.study.explanations.synthetic.text,'固定解題說明');
  await db.query('update public.quiz_study_packages set enabled=false where id=$1',[pack]);
  await db.exec(await fs.readFile('supabase/quiz-study-whole-book-rollback.sql','utf8'));
  assert.equal((await db.query('select count(*) n from public.quiz_attempts where id=$1',[result.attempt_id])).rows[0].n,1);
  await assert.rejects(access(studentId(1),'https://quiz-media.invalid/'+book+'/'+'2'.repeat(64)),/media_unavailable/);
  const hash=(await db.query("select md5(pg_get_functiondef('public.quiz_study_payload(text,uuid,uuid,jsonb)'::regprocedure)) h")).rows[0].h;
  assert.equal(hash,baselineMd5);
 }finally{await db.close();}
});
