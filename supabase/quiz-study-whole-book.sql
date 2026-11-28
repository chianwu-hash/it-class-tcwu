-- Candidate only: deploy matching frontend before enabling any whole-book-v2 package.
-- No production data, grades, attempts, package pins, RLS or media grants are changed.
begin;
do $$begin if md5(pg_get_functiondef('public.quiz_study_payload(text,uuid,uuid,jsonb)'::regprocedure))<>'880aa459a85f01430d851eb7d2f25f8f' then raise exception 'study_payload_baseline_changed';end if;end$$;
alter table public.quiz_study_items add column if not exists primary_page_id text;
alter table public.quiz_study_items add column if not exists reference_page_ids text[] not null default '{}';
alter table public.quiz_study_items drop constraint quiz_study_items_check;
alter table public.quiz_study_items add constraint quiz_study_items_check check(coalesce(
 (primary_page_id is null and cardinality(reference_page_ids)=0 and
  ((book_id is null and primary_page is null and cardinality(reference_pages)=0) or
   (book_id is not null and primary_page>0 and primary_page=any(reference_pages)))) or
 (book_id is not null and primary_page is null and cardinality(reference_pages)=0 and primary_page_id is not null and
  length(primary_page_id) between 1 and 160 and primary_page_id=any(reference_page_ids) and array_position(reference_page_ids,null) is null),false));
alter table public.quiz_textbook_pages drop constraint quiz_textbook_pages_printed_pages_check;
alter table public.quiz_textbook_pages add constraint quiz_textbook_pages_printed_pages_check check(coalesce(
 (cardinality(printed_pages)>0 and 0<all(printed_pages)) or
 (cardinality(printed_pages)=0 and provenance#>>'{reader,contract}'='whole-book-v2' and length(btrim(provenance#>>'{reader,label}')) between 1 and 160),false));
CREATE OR REPLACE FUNCTION public.quiz_study_payload(p_kind text, p_attempt uuid, p_version uuid, p_disclosed jsonb DEFAULT '[]'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare identity jsonb;d jsonb; qa_attempt boolean:=false; private_access boolean:=false;pkg public.quiz_study_packages;link public.quiz_study_items;
 refs jsonb:='{}';explanations jsonb:='{}';pages jsonb;ref jsonb;known boolean;book_ids uuid[]:='{}';key text;field jsonb;reader_book uuid;expected_pages integer:=0;unavailable_books uuid[]:='{}';hidden_groups text[]:='{}';
begin
 if p_kind='past' then
  select a.acceptance_only,
   a.acceptance_only and public.quiz_past_acceptance_version(a.paper_id)=a.version_id
  into qa_attempt,private_access
  from public.quiz_past_attempts a where a.id=p_attempt and a.version_id=p_version and a.user_id=auth.uid();
  qa_attempt:=coalesce(qa_attempt,false); private_access:=coalesce(private_access,false);
  if qa_attempt and not private_access then raise exception 'attempt_unavailable'; end if;
 end if;
 if not exists(select 1 from public.quiz_study_attempts where kind=p_kind and attempt_id=p_attempt and version_id=p_version)
  and not exists(select 1 from public.quiz_study_packages where kind=p_kind and version_id=p_version and (enabled or private_access) and approved) then return '{}'::jsonb;end if;
 if p_kind='normal' and coalesce(public.is_teacher(),false) then
  -- The existing teacher trial joins only an owned session. Derive this book's
  -- grade from that fixed version, never from a browser-provided identity.
  select jsonb_build_object('grade',substring(v.document->'catalog'->>'volume' from '^([3469])')::integer) into identity
   from public.quiz_attempts a join public.quiz_sessions s on s.id=a.session_id join public.quiz_versions v on v.id=s.version_id
   where a.id=p_attempt and a.user_id=auth.uid() and s.owner_id=auth.uid() and v.id=p_version;
  if identity is null then raise exception 'attempt_unavailable';end if;
 else identity:=public.quiz_student_identity();end if;
 if p_kind='normal' then
  select v.document into d from public.quiz_attempts a join public.quiz_sessions s on s.id=a.session_id
   join public.quiz_versions v on v.id=s.version_id where a.id=p_attempt and a.user_id=auth.uid() and v.id=p_version;
 elsif p_kind='past' then
  select v.document into d from public.quiz_past_attempts a join public.quiz_past_versions v on v.id=a.version_id
   join public.quiz_past_papers p on p.id=a.paper_id where a.id=p_attempt and a.user_id=auth.uid() and v.id=p_version and p.grade=(identity->>'grade')::integer;
 else raise exception 'study_unavailable';end if;
 if d is null then raise exception 'attempt_unavailable';end if;
 select p.* into pkg from public.quiz_study_attempts a join public.quiz_study_packages p on p.id=a.package_id
  where a.kind=p_kind and a.attempt_id=p_attempt and a.version_id=p_version;
 if pkg.id is null then
  select * into pkg from public.quiz_study_packages p where p.kind=p_kind and p.version_id=p_version and (p.enabled or private_access) and p.approved order by p.created_at desc,p.id desc limit 1;
  if pkg.id is null then return '{}'::jsonb;end if;
  insert into public.quiz_study_attempts values(p_kind,p_attempt,p_version,pkg.id) on conflict do nothing;
  select p.* into pkg from public.quiz_study_attempts a join public.quiz_study_packages p on p.id=a.package_id where a.kind=p_kind and a.attempt_id=p_attempt and a.version_id=p_version;
 end if;
 if (not pkg.enabled and not private_access) or not pkg.approved then return '{}'::jsonb;end if;
 if pkg.provenance->>'readerContract'='whole-book-v2' then
  for link in select * from public.quiz_study_items where package_id=pkg.id order by group_id,question_id loop
   if p_kind='normal' then
    known:=link.group_id='' and exists(select 1 from jsonb_array_elements(d->'blocks') b,jsonb_array_elements(b->'questions') q where q->>'id'=link.question_id);key:=link.question_id;
   else
    known:=exists(select 1 from jsonb_array_elements(d->'groups') g,jsonb_array_elements(g->'fields') f where g->>'id'=link.group_id and f->>'id'=link.question_id);key:=link.group_id;
   end if;
   if not known then continue;end if;
   if link.book_id is not null then
    if link.primary_page_id is null or not exists(select 1 from public.quiz_textbooks b where b.id=link.book_id and b.enabled and b.grade=(identity->>'grade')::integer)
     or exists(select 1 from unnest(link.reference_page_ids) page_id where not exists(select 1 from public.quiz_textbook_pages p where p.book_id=link.book_id and p.id=page_id)) then
      unavailable_books:=array_append(unavailable_books,link.book_id);
    else
      if not link.book_id=any(book_ids) then book_ids:=array_append(book_ids,link.book_id);end if;
      ref:=refs->key;
      if ref is null then ref:=jsonb_build_object('bookId',link.book_id,'primaryId',link.primary_page_id,'referenceIds',to_jsonb(link.reference_page_ids),'fields','[]'::jsonb);
      elsif ref->>'bookId'=link.book_id::text then ref:=jsonb_set(ref,'{referenceIds}',(ref->'referenceIds')||to_jsonb(link.reference_page_ids));
      else hidden_groups:=array_append(hidden_groups,key);end if;
      if p_kind='past' then ref:=jsonb_set(ref,'{fields}',(ref->'fields')||jsonb_build_array(jsonb_build_object('questionId',link.question_id,'pageId',link.primary_page_id)));end if;
      refs:=jsonb_set(refs,array[key],ref);
    end if;
   end if;
   if link.student_explanation is not null and p_disclosed ? link.question_id then
    explanations:=jsonb_set(explanations,array[link.question_id],jsonb_build_object('text',link.student_explanation,'origin',link.origin));
   end if;
  end loop;
  foreach reader_book in array book_ids loop
   if reader_book=any(unavailable_books) then continue;end if;
   if coalesce(pkg.provenance->'bookPageCounts'->>reader_book::text,'')!~'^[1-9][0-9]{0,7}$' then unavailable_books:=array_append(unavailable_books,reader_book);continue;end if;
   if (select count(*) from public.quiz_textbook_pages p where p.book_id=reader_book)<>(pkg.provenance->'bookPageCounts'->>reader_book::text)::integer
    or exists(select 1 from public.quiz_textbook_pages p where p.book_id=reader_book and (
      coalesce(p.provenance#>>'{reader,contract}','')<>'whole-book-v2'
      or coalesce(p.provenance#>>'{reader,ordinal}','')!~'^[1-9][0-9]{0,7}$'
      or coalesce(length(btrim(p.provenance#>>'{reader,label}')),0) not between 1 and 160
      or coalesce(length(btrim(p.provenance#>>'{reader,section}')),0) not between 1 and 160))
    or exists(select 1 from public.quiz_textbooks b where b.id=reader_book and length(btrim(b.title)) not between 1 and 160)
    or (select count(distinct p.provenance#>>'{reader,ordinal}') from public.quiz_textbook_pages p where p.book_id=reader_book)<>(pkg.provenance->'bookPageCounts'->>reader_book::text)::integer then
     unavailable_books:=array_append(unavailable_books,reader_book);continue;
   end if;
   if (select min((p.provenance#>>'{reader,ordinal}')::integer) from public.quiz_textbook_pages p where p.book_id=reader_book)<>1
    or (select max((p.provenance#>>'{reader,ordinal}')::integer) from public.quiz_textbook_pages p where p.book_id=reader_book)<>(pkg.provenance->'bookPageCounts'->>reader_book::text)::integer then
     unavailable_books:=array_append(unavailable_books,reader_book);continue;
   end if;
   expected_pages:=expected_pages+(pkg.provenance->'bookPageCounts'->>reader_book::text)::integer;
  end loop;
  select coalesce(array_agg(id),'{}'::uuid[]) into book_ids from unnest(book_ids) id where not id=any(unavailable_books);
  select coalesce(jsonb_object_agg(k,v),'{}'::jsonb) into refs from jsonb_each(refs) as pair(k,v) where (v->>'bookId')::uuid=any(book_ids) and not k=any(hidden_groups);
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'bookId',p.book_id,'printedPages',p.printed_pages,
   'sequence',p.book_id::text||':'||p.sequence,'url','https://quiz-media.invalid/'||p.book_id::text||'/'||p.sha256,
   'label',btrim(p.provenance#>>'{reader,label}'),'section',btrim(p.provenance#>>'{reader,section}'),
   'ordinal',(p.provenance#>>'{reader,ordinal}')::integer,'bookTitle',btrim(b.title))
   order by p.book_id,(p.provenance#>>'{reader,ordinal}')::integer),'[]'::jsonb) into pages
   from public.quiz_textbook_pages p join public.quiz_textbooks b on b.id=p.book_id where p.book_id=any(book_ids);
  return jsonb_build_object('schema',2,'kind',p_kind,'attemptId',p_attempt,'versionId',p_version,'packageId',pkg.id,
   'expectedPageCount',expected_pages,'pages',pages,'references',refs,'explanations',explanations);
 end if;
 for link in select * from public.quiz_study_items where package_id=pkg.id order by group_id,question_id loop
  if p_kind='normal' then
   known:=link.group_id='' and exists(select 1 from jsonb_array_elements(d->'blocks') b,jsonb_array_elements(b->'questions') q where q->>'id'=link.question_id);
   key:=link.question_id;
  else
   known:=exists(select 1 from jsonb_array_elements(d->'groups') g,jsonb_array_elements(g->'fields') f where g->>'id'=link.group_id and f->>'id'=link.question_id);
   key:=link.group_id;
  end if;
  if not known then continue;end if;
  if link.book_id is not null and exists(select 1 from public.quiz_textbooks b where b.id=link.book_id and b.enabled and b.grade=(identity->>'grade')::integer)
   and not exists(select 1 from unnest(link.reference_pages) n where not exists(select 1 from public.quiz_textbook_pages p where p.book_id=link.book_id and n=any(p.printed_pages))) then
   if not link.book_id=any(book_ids) then book_ids:=array_append(book_ids,link.book_id);end if;
   ref:=refs->key;
   if ref is null then ref:=jsonb_build_object('bookId',link.book_id,'primary',link.primary_page,'references',to_jsonb(link.reference_pages),'fields','[]'::jsonb);
   elsif ref->>'bookId'=link.book_id::text then ref:=jsonb_set(ref,'{references}',(ref->'references')||to_jsonb(link.reference_pages));end if;
   if p_kind='past' and ref->>'bookId'=link.book_id::text then ref:=jsonb_set(ref,'{fields}',(ref->'fields')||jsonb_build_array(jsonb_build_object('questionId',link.question_id,'page',link.primary_page)));end if;
   refs:=jsonb_set(refs,array[key],ref);
  end if;
  if link.student_explanation is not null and p_disclosed ? link.question_id then
   explanations:=jsonb_set(explanations,array[link.question_id],jsonb_build_object('text',link.student_explanation,'origin',link.origin));
  end if;
 end loop;
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'bookId',p.book_id,'printedPages',p.printed_pages,
  'sequence',p.book_id::text||':'||p.sequence,'url','https://quiz-media.invalid/'||p.book_id::text||'/'||p.sha256) order by p.book_id,p.printed_pages[1]),'[]') into pages
  from public.quiz_textbook_pages p where p.book_id=any(book_ids);
 return jsonb_build_object('schema',1,'kind',p_kind,'attemptId',p_attempt,'versionId',p_version,'packageId',pkg.id,'pages',pages,'references',refs,'explanations',explanations);
end$function$;
revoke all on function public.quiz_study_payload(text,uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.quiz_study_payload(text,uuid,uuid,jsonb) to service_role;
commit;
