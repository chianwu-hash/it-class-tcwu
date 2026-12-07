-- Exact original teacher-guide pages for newly composed papers.
begin;
set local lock_timeout='4s';
select pg_advisory_xact_lock(hashtextextended('quiz-pool-study-page-ids',0));
do $$begin
 if not exists(select 1 from pg_proc where oid='public.quiz_bind_composed_study()'::regprocedure
  and md5(replace(prosrc,chr(13),'')) in ('f997431f835005e73697cff01e12dc04','fcf0292b33a9d537015ac40519ba4e68')) then
  raise exception 'STUDY_BINDING_BASELINE_CHANGED';
 end if;
end$$;
alter table public.quiz_pool_study_sources
 add column if not exists primary_page_id text,
 add column if not exists reference_page_ids text[] not null default '{}';
do $$begin
 if not exists(select 1 from pg_constraint where conrelid='public.quiz_pool_study_sources'::regclass and conname='quiz_pool_study_page_ids_check') then
  alter table public.quiz_pool_study_sources
   add constraint quiz_pool_study_page_ids_check check (
    (primary_page_id is null and cardinality(reference_page_ids)=0)
    or (book_id is not null and primary_page_id is not null
     and primary_page_id ~ '^[a-zA-Z0-9_-]{1,100}$'
     and cardinality(reference_page_ids) between 1 and 100
     and primary_page_id=any(reference_page_ids)
     and array_position(reference_page_ids,null) is null
     and not (''=any(reference_page_ids)))
   );
 end if;
end$$;
create or replace function public.quiz_bind_composed_study()
 returns trigger language plpgsql security definer set search_path='' as $function$
declare
 v uuid; d jsonb; pkg uuid;
 sources public.quiz_pool_study_sources[];
 item public.quiz_pool_study_sources;
 use_ids boolean; book uuid; primary_id text; ref_ids text[];
 notes jsonb; counts jsonb;
begin
 select s.version_id,x.document into v,d from public.quiz_sessions s
 join public.quiz_versions x on x.id=s.version_id
 where s.id=new.session_id and s.owner_id=new.user_id and s.access_mode='self';
 if v is null or exists(select 1 from public.quiz_attempts where session_id=new.session_id)
  or exists(select 1 from public.quiz_study_packages where kind='normal' and version_id=v) then return new;end if;
 select array_agg(src) into sources from jsonb_array_elements(d->'blocks') block,
   lateral jsonb_array_elements(block->'questions') q
  join public.quiz_pool_study_sources src on src.question_id=q->>'id' and src.question=q and src.enabled
  join public.quiz_question_pool pool on pool.question_id=src.question_id and pool.usable and pool.question=q
  join public.quiz_pool_membership member on member.question_id=pool.question_id and member.course_id=src.course_id
  join public.quiz_courses course on course.id=src.course_id and course.enabled
  left join public.quiz_textbooks book on book.id=src.book_id and book.enabled and book.grade=course.grade
  where d->'catalog'->>'course_id'=src.course_id
   and (src.book_id is null or book.id is not null)
   and (
    (src.primary_page_id is null and cardinality(src.reference_page_ids)=0
     and not exists(select 1 from unnest(src.reference_pages) page_number
      where not exists(select 1 from public.quiz_textbook_pages page
       where page.book_id=src.book_id and page_number=any(page.printed_pages))))
    or
    (src.book_id is not null and src.primary_page_id is not null
     and src.primary_page_id=any(src.reference_page_ids)
     and not exists(select 1 from unnest(src.reference_page_ids) page_id
      where not exists(select 1 from public.quiz_textbook_pages page
       where page.book_id=src.book_id and page.id=page_id)))
   );
 if sources is null then return new;end if;
 select bool_or(s.primary_page_id is not null) into use_ids from unnest(sources) s;
 if use_ids then
  select coalesce(jsonb_object_agg(b.book_id::text,(select count(*) from public.quiz_textbook_pages p where p.book_id=b.book_id)),'{}')
   into counts from (select distinct x.book_id from unnest(sources) x where x.book_id is not null) b;
 end if;
 pkg:=gen_random_uuid();
 insert into public.quiz_study_packages(id,kind,version_id,approved,enabled,provenance)
 values(pkg,'normal',v,true,false,jsonb_build_object('method','approved_pool_source_exact_jsonb_match','schema',case when use_ids then 2 else 1 end)||case when use_ids then jsonb_build_object('readerContract','whole-book-v2','bookPageCounts',counts) else '{}'::jsonb end);
 for item in select * from unnest(sources) loop
  book:=item.book_id; primary_id:=item.primary_page_id; ref_ids:=item.reference_page_ids;
  notes:=item.teacher_notes||jsonb_build_object('source_provenance',item.provenance);
  if use_ids and book is not null and primary_id is null then
   -- Resolve old numeric references only when each one identifies a unique page.
   if exists(select 1 from unnest(item.reference_pages) n where
     (select count(*) from public.quiz_textbook_pages p where p.book_id=book and n=any(p.printed_pages))<>1) then
    book:=null;
    notes:=notes||jsonb_build_object('book_match_status','no_reliable_match','unmatched_explanation','教冊頁碼有重複，尚未核定唯一原頁。');
   else
    select p.id into primary_id from public.quiz_textbook_pages p
     where p.book_id=book and item.primary_page=any(p.printed_pages);
    select array_agg(p.id order by p.sequence,p.id) into ref_ids from public.quiz_textbook_pages p
     where p.book_id=book and p.printed_pages&&item.reference_pages;
   end if;
  end if;
  if use_ids and book is not null and (
   exists(select 1 from public.quiz_textbooks t where t.id=book and length(btrim(t.title)) not between 1 and 160)
   or exists(select 1 from public.quiz_textbook_pages p where p.book_id=book
    and (p.provenance#>>'{reader,contract}' is distinct from 'whole-book-v2'
     or coalesce(p.provenance#>>'{reader,ordinal}','')!~'^[1-9][0-9]{0,7}$'
     or coalesce(length(btrim(p.provenance#>>'{reader,label}')),0) not between 1 and 160
     or coalesce(length(btrim(p.provenance#>>'{reader,section}')),0) not between 1 and 160))
   or (select count(distinct p.provenance#>>'{reader,ordinal}') from public.quiz_textbook_pages p where p.book_id=book)
     <>(counts->>book::text)::integer
   or (select min(case when p.provenance#>>'{reader,ordinal}' ~ '^[1-9][0-9]{0,7}$'
     then (p.provenance#>>'{reader,ordinal}')::integer end) from public.quiz_textbook_pages p where p.book_id=book)<>1
   or (select max(case when p.provenance#>>'{reader,ordinal}' ~ '^[1-9][0-9]{0,7}$'
     then (p.provenance#>>'{reader,ordinal}')::integer end) from public.quiz_textbook_pages p where p.book_id=book)
      <>(counts->>book::text)::integer
  ) then
   if item.primary_page_id is not null then raise exception 'guide_reader_metadata_missing';end if;
   book:=null;
   notes:=notes||jsonb_build_object('book_match_status','no_reliable_match','unmatched_explanation','舊教材尚未建立整冊原頁索引。');
  end if;
  insert into public.quiz_study_items(package_id,question_id,book_id,primary_page,reference_pages,
   student_explanation,origin,teacher_notes,primary_page_id,reference_page_ids)
  values(pkg,item.question_id,book,
   case when not use_ids then item.primary_page end,
   case when not use_ids then item.reference_pages else '{}'::integer[] end,
   item.student_explanation,
   case when item.primary_page_id is not null and item.teacher_notes->>'explanation_origin' in ('publisher','official')
    then item.teacher_notes->>'explanation_origin' else 'ai' end,
   notes,
   case when use_ids and book is not null then primary_id end,
   case when use_ids and book is not null then ref_ids else '{}'::text[] end);
 end loop;
 update public.quiz_study_packages set enabled=true where id=pkg;
 return new;
end$function$;
commit;
