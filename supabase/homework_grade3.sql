-- Expand homework submission system to support Grade 3 (grade3-115-1, classes 3xx)
-- with strict per-course isolation from Grade 6 (grade6-115-1, classes 6xx).
begin;
set local lock_timeout = '5s';

do $drop_checks$
declare r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.homework_assignments'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) like '%course_id%'
        or pg_get_constraintdef(oid) like '%class_code%'
      )
  loop
    execute format('alter table public.homework_assignments drop constraint %I', r.conname);
  end loop;
end $drop_checks$;

alter table public.homework_assignments
  add constraint homework_assignments_course_id_check
    check (course_id in ('grade3-115-1', 'grade6-115-1')),
  add constraint homework_assignments_class_code_check
    check (
      (course_id = 'grade6-115-1' and (class_code = '*' or class_code ~ '^6[0-9]{2}$'))
      or (course_id = 'grade3-115-1' and (class_code = '*' or class_code ~ '^3[0-9]{2}$'))
    );

create or replace function public.homework_action(p_action text, p_data jsonb default '{}'::jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
#variable_conflict use_column
declare
 uid uuid:=auth.uid(); teacher boolean:=coalesce(public.is_teacher(),false);
 v_email text; cls text; student_course text; v_course text;
 a public.homework_assignments; s public.homework_submissions; result jsonb;
begin
 if uid is null then raise exception 'login_required'; end if;
 select lower(u.email) into v_email from auth.users u where u.id=uid and u.email_confirmed_at is not null;
 if v_email is null then raise exception 'login_required'; end if;
 select e.class_code into cls
   from public.student_enrollments e
   where e.school_year=115 and e.email=v_email and (e.class_code like '3%' or e.class_code like '6%')
   order by e.class_code desc limit 1;
 student_course := case
   when cls like '3%' then 'grade3-115-1'
   when cls like '6%' then 'grade6-115-1'
   else null
 end;
 if p_action='list' then
   if not teacher and cls is null then raise exception 'roster_required'; end if;
   select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'instructions',a.instructions,
     'week_code',a.week_code,'class_code',a.class_code,'state',a.state,'course_id',a.course_id,
     'submission',(select jsonb_build_object('upload_id',s.upload_id,'status',s.status,'feedback',s.feedback,
       'submitted_at',s.submitted_at,'reviewed_at',s.reviewed_at,'file_name',u.file_name)
       from public.homework_submissions s join public.homework_uploads u on u.id=s.upload_id where s.assignment_id=a.id and s.user_id=uid)
     ) order by a.course_id,a.week_code,a.created_at),'[]') into result
   from public.homework_assignments a where (teacher and a.owner_user_id=uid) or
     (not teacher and a.state<>'draft' and a.course_id=student_course and a.class_code in ('*',cls));
   return jsonb_build_object('assignments',result,'teacher',teacher,'class_code',cls,'course_id',student_course,'max_file_bytes',(select max_file_bytes from public.homework_settings where id));
 end if;
 if p_action='create' then
   if not teacher then raise exception 'teacher_required'; end if;
   if not exists(select 1 from public.drive_connections where owner_user_id=uid) then raise exception 'drive_required'; end if;
   v_course := coalesce(nullif(p_data->>'course_id',''), 'grade6-115-1');
   insert into public.homework_assignments(owner_user_id,course_id,week_code,title,instructions,class_code)
     values(uid,v_course,p_data->>'week_code',trim(p_data->>'title'),coalesce(p_data->>'instructions',''),p_data->>'class_code') returning * into a;
   return to_jsonb(a);
 end if;
 select * into a from public.homework_assignments where id=(p_data->>'assignment_id')::uuid for update;
 if a.id is null then raise exception 'assignment_unavailable'; end if;
 if p_action='upload_context' then
   if cls is null or a.course_id is distinct from student_course or a.class_code not in ('*',cls) or a.state<>'open' or a.drive_folder_id is null then raise exception 'assignment_unavailable'; end if;
   return to_jsonb(a) || jsonb_build_object('max_file_bytes',(select max_file_bytes from public.homework_settings where id));
 end if;
 if not teacher or a.owner_user_id<>uid then raise exception 'teacher_required'; end if;
 if p_action='context' then return to_jsonb(a); end if;
 if p_action='set_state' then
   if p_data->>'state' not in ('open','closed') or (p_data->>'state'='open' and a.drive_folder_id is null) then raise exception 'invalid_state'; end if;
   update public.homework_assignments set state=p_data->>'state' where id=a.id;
   return jsonb_build_object('ok',true);
 end if;
 if p_action='roster' then
   select coalesce(jsonb_agg(jsonb_build_object('email',e.email,'class_code',e.class_code,'seat_no',e.seat_no,'display_name',e.display_name,
     'user_id',u.id,'status',coalesce(s.status,'missing'),'upload_id',s.upload_id,'feedback',s.feedback,
     'submitted_at',s.submitted_at,'file_name',f.file_name,'drive_file_id',f.drive_file_id)
     order by e.class_code,e.seat_no),'[]') into result
   from public.student_enrollments e left join auth.users u on lower(u.email)=e.email
   left join public.homework_submissions s on s.user_id=u.id and s.assignment_id=a.id
   left join public.homework_uploads f on f.id=s.upload_id
   where e.school_year=115
     and e.class_code like (case when a.course_id='grade3-115-1' then '3%' else '6%' end)
     and a.class_code in ('*',e.class_code);
   return jsonb_build_object('assignment',to_jsonb(a),'students',result);
 end if;
 if p_action='review' then
   if p_data->>'status' not in ('passed','needs_revision') or length(coalesce(p_data->>'feedback',''))>2000 then raise exception 'invalid_review'; end if;
   select * into s from public.homework_submissions where assignment_id=a.id and user_id=(p_data->>'user_id')::uuid for update;
   if s.upload_id is null or s.upload_id is distinct from (p_data->>'upload_id')::uuid then raise exception 'version_changed'; end if;
   if s.status=p_data->>'status' and s.feedback=coalesce(p_data->>'feedback','') then return jsonb_build_object('ok',true); end if;
   update public.homework_submissions set status=p_data->>'status',feedback=coalesce(p_data->>'feedback',''),reviewed_at=now()
     where assignment_id=a.id and user_id=s.user_id;
   insert into public.homework_events(assignment_id,user_id,upload_id,actor_id,event,feedback)
     values(a.id,s.user_id,s.upload_id,uid,p_data->>'status',coalesce(p_data->>'feedback',''));
   return jsonb_build_object('ok',true);
 end if;
 raise exception 'invalid_action';
end $function$;
revoke all on function public.homework_action(text,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.homework_action(text,jsonb) to postgres;
grant execute on function public.homework_action(text,jsonb) to authenticated;
grant execute on function public.homework_action(text,jsonb) to service_role;

create or replace function public.homework_reserve(p_user uuid, p_assignment uuid, p_id uuid, p_drive_id text, p_name text, p_size integer, p_sha256 text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare a public.homework_assignments; u public.homework_uploads; cls text; student_course text;
begin
 if p_size>(select max_file_bytes from public.homework_settings where id) then raise exception 'file_size'; end if;
 select * into a from public.homework_assignments where id=p_assignment for update;
 select e.class_code into cls from public.student_enrollments e join auth.users x on lower(x.email)=e.email
   where x.id=p_user and x.email_confirmed_at is not null and e.school_year=115 and (e.class_code like '3%' or e.class_code like '6%')
   order by e.class_code desc limit 1;
 student_course := case when cls like '3%' then 'grade3-115-1' when cls like '6%' then 'grade6-115-1' else null end;
 if cls is null or a.id is null or a.course_id is distinct from student_course or a.state<>'open' or a.drive_folder_id is null or a.class_code not in ('*',cls) then raise exception 'assignment_unavailable'; end if;
 select * into u from public.homework_uploads where id=p_id;
 if u.id is not null then
   if u.user_id<>p_user or u.assignment_id<>p_assignment or u.sha256<>p_sha256 or u.file_name<>p_name or u.file_size<>p_size then raise exception 'upload_conflict'; end if;
   return to_jsonb(u);
 end if;
 -- A new attempt explicitly replaces any unfinished attempt for this assignment.
 update public.homework_uploads set expires_at=now() where assignment_id=p_assignment and user_id=p_user and submitted_at is null and expires_at>now();
 if (select count(*) from public.homework_uploads where assignment_id=p_assignment and user_id=p_user and created_at>now()-interval '1 hour')>=10 then raise exception 'upload_limit'; end if;
 insert into public.homework_uploads(id,assignment_id,user_id,drive_file_id,file_name,file_size,sha256)
   values(p_id,p_assignment,p_user,p_drive_id,p_name,p_size,p_sha256) returning * into u;
 return to_jsonb(u);
end $function$;
revoke all on function public.homework_reserve(uuid,uuid,uuid,text,text,integer,text) from public, anon, authenticated, service_role;
grant execute on function public.homework_reserve(uuid,uuid,uuid,text,text,integer,text) to postgres;
grant execute on function public.homework_reserve(uuid,uuid,uuid,text,text,integer,text) to service_role;

create or replace function public.homework_finalize(p_user uuid, p_id uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare u public.homework_uploads; a public.homework_assignments; cls text; student_course text;
begin
 select * into u from public.homework_uploads where id=p_id and user_id=p_user;
 if u.id is null then raise exception 'upload_unavailable'; end if;
 select * into a from public.homework_assignments where id=u.assignment_id for update;
 select * into u from public.homework_uploads where id=p_id for update;
 if u.submitted_at is not null then return jsonb_build_object('ok',true); end if;
 select e.class_code into cls from public.student_enrollments e join auth.users x on lower(x.email)=e.email
   where x.id=p_user and e.school_year=115 and (e.class_code like '3%' or e.class_code like '6%')
   order by e.class_code desc limit 1;
 student_course := case when cls like '3%' then 'grade3-115-1' when cls like '6%' then 'grade6-115-1' else null end;
 if cls is null or a.course_id is distinct from student_course or a.class_code not in ('*',cls) or a.state<>'open' or u.expires_at<=now() then raise exception 'upload_expired'; end if;
 update public.homework_uploads set submitted_at=now() where id=p_id;
 insert into public.homework_submissions(assignment_id,user_id,upload_id,status,submitted_at)
   values(u.assignment_id,p_user,p_id,'submitted',now()) on conflict(assignment_id,user_id)
   do update set upload_id=excluded.upload_id,status='submitted',feedback='',submitted_at=excluded.submitted_at,reviewed_at=null;
 insert into public.homework_events(assignment_id,user_id,upload_id,actor_id,event) values(u.assignment_id,p_user,p_id,p_user,'submitted');
 return jsonb_build_object('ok',true);
end $function$;
revoke all on function public.homework_finalize(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.homework_finalize(uuid,uuid) to postgres;
grant execute on function public.homework_finalize(uuid,uuid) to service_role;

create or replace function public.homework_review(p_action text, p_data jsonb default '{}'::jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
 uid uuid:=auth.uid(); teacher boolean:=coalesce(public.is_teacher(),false);
 a public.homework_assignments; u public.homework_uploads; s public.homework_submissions;
 target uuid; cls text; student_course text; result jsonb; lines jsonb; line jsonb; pt jsonb;
 v_feedback text; newstatus text;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null) then raise exception 'login_required'; end if;
 select * into a from public.homework_assignments where id=(p_data->>'assignment_id')::uuid for update;
 if a.id is null then raise exception 'assignment_unavailable'; end if;
 if teacher then
  if a.owner_user_id<>uid then raise exception 'teacher_required'; end if;
  target:=(p_data->>'user_id')::uuid;
 else
  target:=uid;
  if p_data ? 'user_id' and (p_data->>'user_id')::uuid<>uid then raise exception 'teacher_required'; end if;
  select e.class_code into cls from public.student_enrollments e join auth.users x on lower(x.email)=e.email
    where x.id=uid and e.school_year=115 and (e.class_code like '3%' or e.class_code like '6%')
    order by e.class_code desc limit 1;
  student_course := case when cls like '3%' then 'grade3-115-1' when cls like '6%' then 'grade6-115-1' else null end;
  if cls is null or a.course_id is distinct from student_course or a.class_code not in ('*',cls) or a.state='draft' then raise exception 'assignment_unavailable'; end if;
 end if;
 if p_action='history' then
  select coalesce(jsonb_agg(v order by v->>'submitted_at',v->>'id'),'[]') into result from (
   select jsonb_build_object('id',f.id,'file_name',f.file_name,'file_size',f.file_size,'submitted_at',f.submitted_at,
    'latest',f.id=sub.upload_id,'status',case when f.id=sub.upload_id then sub.status else coalesce(ev.event,'submitted') end,
    'feedback',coalesce(an.feedback,case when f.id=sub.upload_id then sub.feedback else ev.feedback end,''),
    'strokes',coalesce(an.strokes,'[]'::jsonb),'annotation_updated_at',an.updated_at) v
   from public.homework_uploads f
   left join public.homework_submissions sub on sub.assignment_id=f.assignment_id and sub.user_id=f.user_id
   left join public.homework_annotations an on an.upload_id=f.id
   left join lateral (select event,feedback from public.homework_events e where e.upload_id=f.id order by e.id desc limit 1) ev on true
   where f.assignment_id=a.id and f.user_id=target and f.submitted_at is not null
  ) rows;
  return jsonb_build_object('versions',result,'teacher',teacher);
 end if;
 select * into u from public.homework_uploads where id=(p_data->>'upload_id')::uuid and assignment_id=a.id and submitted_at is not null;
 if u.id is null or (not teacher and u.user_id<>uid) then raise exception 'assignment_unavailable'; end if;
 if p_action='media_context' then
  return jsonb_build_object('owner_user_id',a.owner_user_id,'drive_file_id',u.drive_file_id,'file_name',u.file_name,'file_size',u.file_size);
 end if;
 if p_action<>'save' or not teacher then raise exception 'teacher_required'; end if;
 select * into s from public.homework_submissions where assignment_id=a.id and user_id=u.user_id for update;
 if s.upload_id is distinct from u.id then raise exception 'version_changed'; end if;
 if p_data ? 'feedback' or p_data ? 'strokes' then
  -- Optimistic lock prevents another tab from silently overwriting a saved annotation.
  if (select updated_at from public.homework_annotations where upload_id=u.id) is distinct from (p_data->>'annotation_updated_at')::timestamptz then raise exception 'version_changed'; end if;
  v_feedback:=coalesce(p_data->>'feedback',s.feedback);lines:=coalesce(p_data->'strokes','[]'::jsonb);
  if length(v_feedback)>2000 or jsonb_typeof(lines)<>'array' or octet_length(lines::text)>250000 then raise exception 'invalid_review'; end if;
  if jsonb_array_length(lines)>300 then raise exception 'invalid_review'; end if;
  for line in select value from jsonb_array_elements(lines) loop
   if coalesce(line->>'color','') !~ '^#[0-9a-fA-F]{6}$' or jsonb_typeof(line->'width') is distinct from 'number' or (line->>'width')::numeric not between 0.001 and 0.03 or jsonb_typeof(line->'points') is distinct from 'array' then raise exception 'invalid_review'; end if;
   if jsonb_array_length(line->'points') not between 1 and 4000 then raise exception 'invalid_review'; end if;
   for pt in select value from jsonb_array_elements(line->'points') loop
    if jsonb_typeof(pt)<>'array' then raise exception 'invalid_review'; end if;
    if jsonb_array_length(pt)<>2 or jsonb_typeof(pt->0)<>'number' or jsonb_typeof(pt->1)<>'number' or (pt->>0)::numeric not between 0 and 1 or (pt->>1)::numeric not between 0 and 1 then raise exception 'invalid_review'; end if;
   end loop;
  end loop;
  insert into public.homework_annotations(upload_id,strokes,feedback) values(u.id,lines,v_feedback)
   on conflict(upload_id) do update set strokes=excluded.strokes,feedback=excluded.feedback,updated_at=clock_timestamp();
  update public.homework_submissions set feedback=v_feedback where assignment_id=a.id and user_id=u.user_id;
 end if;
 if p_data ? 'status' then
  newstatus:=p_data->>'status';
  if newstatus not in ('submitted','passed','needs_revision') then raise exception 'invalid_review'; end if;
  if s.status<>newstatus then
   update public.homework_submissions set status=newstatus,reviewed_at=case when newstatus='submitted' then null else now() end where assignment_id=a.id and user_id=u.user_id;
   insert into public.homework_events(assignment_id,user_id,upload_id,actor_id,event,feedback)
    select a.id,u.user_id,u.id,uid,newstatus,x.feedback from public.homework_submissions x where x.assignment_id=a.id and x.user_id=u.user_id;
  end if;
 end if;
 return jsonb_build_object('ok',true,'annotation_updated_at',(select updated_at from public.homework_annotations where upload_id=u.id));
end $function$;
revoke all on function public.homework_review(text,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.homework_review(text,jsonb) to postgres;
grant execute on function public.homework_review(text,jsonb) to authenticated;
grant execute on function public.homework_review(text,jsonb) to service_role;

create or replace function public.homework_thumbnail_access(object_name text, writing boolean default false)
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
 select exists(
  select 1 from public.homework_uploads u
  join public.homework_assignments a on a.id=u.assignment_id
  join auth.users x on x.id=auth.uid() and x.email_confirmed_at is not null
  where object_name=a.id::text||'/'||u.id::text||'.jpg' and u.submitted_at is not null
  and (u.file_name ~* '\.(png|jpe?g|webp|gif|pdf)$')
  and (
   (coalesce(public.is_teacher(),false) and a.owner_user_id=x.id)
   or (not coalesce(public.is_teacher(),false) and u.user_id=x.id and a.state<>'draft'
    and exists(select 1 from public.student_enrollments e where e.school_year=115 and e.email=lower(x.email)
     and e.class_code like (case when a.course_id='grade3-115-1' then '3%' else '6%' end)
     and a.class_code in ('*',e.class_code))
    and (not writing or exists(select 1 from public.homework_submissions s where s.upload_id=u.id and s.status='submitted')))
  )
 );
$function$;
revoke all on function public.homework_thumbnail_access(text,boolean) from public, anon, authenticated, service_role;
grant execute on function public.homework_thumbnail_access(text,boolean) to postgres;
grant execute on function public.homework_thumbnail_access(text,boolean) to authenticated;
grant execute on function public.homework_thumbnail_access(text,boolean) to service_role;

create or replace function public.garden_growth(p_course_id text, p_action text default 'get'::text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
 uid uuid:=auth.uid(); r record; j jsonb; a jsonb; result jsonb:='[]';
 prefix text; reward_id text; k text; n integer; i integer; units integer;
 pending_id text; pending_i integer; awid text;
 leaves integer; flowers integer; new_leaves integer; new_flowers integer;
 g public.garden_growth; pet boolean:=false; ord jsonb; old_awards jsonb; converted_base jsonb; converted_order jsonb; item_keys jsonb;
begin
 if uid is null then raise exception 'authentication_required';end if;
 if p_course_id not in ('grade3-114-2','grade3-115-1','grade4-115-1','grade6-115-1','grade9-115-1') or p_action not in ('get','seen') then raise exception 'invalid_request';end if;
 if coalesce(public.is_teacher(),false) or not exists(
  select 1 from auth.users u join public.student_enrollments e on e.email=lower(u.email)
  where u.id=uid and u.email_confirmed_at is not null and e.school_year=115
  and left(e.class_code,1)=substring(p_course_id from 6 for 1)
 ) then raise exception 'student_required';end if;
 perform pg_advisory_xact_lock(hashtextextended('garden-growth:'||uid::text,0));
 for r in select c.*,s.completed,s.current_level from public.garden_reward_catalog c
  join public.student_progress s on s.user_id=uid and s.course_id=c.course_id
   and s.week_code=c.week_code and s.activity_key=c.activity_key
  where c.course_id=p_course_id order by c.week_code,c.activity_key
 loop
  prefix:=r.course_id||':'||r.week_code||':'||r.activity_key||':';
  if r.kind='typing' and not (coalesce(r.reward_mode,'')='boss' and r.total_levels=1) then
   if r.reward_mode='five-then-flower' and r.total_levels=6 then
    n:=case when r.completed or coalesce(r.current_level,0)>=6 then 1 else 0 end;
   else
   n:=greatest(0,least(r.total_levels-1,case when r.completed then r.total_levels-1 else coalesce(r.current_level,0)-1 end));
   end if;
   for i in 1..n loop result:=result||jsonb_build_array(jsonb_build_object('id',prefix||'typing-leaf:'||i,'kind','typing-leaf'));end loop;
   if r.completed then result:=result||jsonb_build_array(jsonb_build_object('id',prefix||'flower:'||r.total_levels,'kind','flower'));end if;
  elsif r.completed then
   k:=case r.kind when 'typing' then 'flower' when 'quiz' then 'quiz-leaf' when 'practical' then 'practical-leaf' end;
   if k is not null then result:=result||jsonb_build_array(jsonb_build_object('id',prefix||k||':1','kind',k));end if;
  end if;
 end loop;
 if p_course_id in ('grade3-115-1','grade4-115-1','grade6-115-1','grade9-115-1') then
  if p_course_id not in ('grade4-115-1','grade9-115-1') then
  j:=public.typing_foundation_action('list',p_course_id,'{"include_zhuyin":true}');
  for a in select value from jsonb_array_elements(j) loop
   if (a->>'completed')::boolean and exists(select 1 from public.garden_reward_catalog c where c.course_id=p_course_id and c.week_code='foundation' and c.activity_key=a->>'lesson_key' and c.kind='foundation') then result:=result||jsonb_build_array(jsonb_build_object('id',p_course_id||':foundation:'||(a->>'lesson_key')||':foundation-leaf:1','kind','foundation-leaf'));end if;
  end loop;
  result:=result||public.foundation_milestone_rewards(p_course_id,j);
  end if;
  j:=public.quiz_rewards(jsonb_build_object('course_id',p_course_id));
  for a in select value from jsonb_array_elements(coalesce(j->'flowers','[]')) loop
   result:=result||jsonb_build_array(jsonb_build_object('id',p_course_id||':00:practice_'||(a->>'id')||':flower:1','kind','flower','sourceType','past_exam'));
  end loop;
  for a in select value from jsonb_array_elements(j->'awards') loop
   awid:=a->>'id';units:=coalesce((a->>'half_units')::integer,2);
   if units not between 1 and 2000 then raise exception 'invalid_reward';end if;
   for i in 0..units-1 loop
    if pending_id is null then pending_id:=awid;pending_i:=i;
    else
     reward_id:=case when pending_id=awid and units=2 then awid else 'pair:'||pending_id||':'||pending_i||':'||awid||':'||i end;
     result:=result||jsonb_build_array(jsonb_build_object('id',p_course_id||':00:practice_'||reward_id||':quiz-leaf:1','kind','quiz-leaf'));
     pending_id:=null;
    end if;
   end loop;
  end loop;
 end if;
 if p_course_id in ('grade3-115-1','grade6-115-1') then
  j:=public.homework_action('list','{}');
  for a in select value from jsonb_array_elements(j->'assignments') loop
   if a->>'course_id'=p_course_id and jsonb_typeof(a->'submission')='object' then
    prefix:=p_course_id||':'||(a->>'week_code')||':homework_'||(a->>'id')||':homework-leaf:';
    result:=result||jsonb_build_array(jsonb_build_object('id',prefix||'1','kind','homework-leaf'));
    if a->'submission'->>'status'='passed' then result:=result||jsonb_build_array(jsonb_build_object('id',prefix||'2','kind','homework-leaf'));end if;
   end if;
  end loop;
 end if;
 if p_course_id='grade6-115-1' then
  j:=public.reading_action('list','{}');
  for a in select value from jsonb_array_elements(j->'periods') loop
   if a->>'course_id'=p_course_id and jsonb_typeof(a->'submission')='object' then
    prefix:=p_course_id||':'||(a->>'week_code')||':reading_'||(a->>'id')||':homework-leaf:';
    result:=result||jsonb_build_array(jsonb_build_object('id',prefix||'1','kind','homework-leaf'));
    if a->'submission'->>'status'='passed' then result:=result||jsonb_build_array(jsonb_build_object('id',prefix||'2','kind','homework-leaf'));end if;
   end if;
  end loop;
 end if;
 if to_regprocedure('public.garden_test_rewards(text)') is not null then
  result := result || public.garden_test_rewards(p_course_id);
 end if;
 result:=result||public.quiz_partner_reward_ids(p_course_id);
 select count(*) filter(where value->>'kind'<>'flower'),count(*) filter(where value->>'kind'='flower') into leaves,flowers from jsonb_array_elements(result);
 select * into g from public.garden_growth where user_id=uid and course_id=p_course_id;
 if g.user_id is not null and g.reward_version<2 then
  if to_regprocedure('public.quiz_rewards_before_past_flowers(jsonb)') is not null then
   old_awards:=public.quiz_rewards_before_past_flowers(jsonb_build_object('course_id',p_course_id))->'awards';
   converted_base:=public.garden_convert_quiz_snapshot(g.baseline,old_awards,p_course_id);
   converted_order:=public.garden_convert_quiz_snapshot(g.reward_order,old_awards,p_course_id);
   update public.garden_growth set baseline=converted_base,reward_order=converted_order,reward_version=2,
    leaf_floor=least(44,(select count(*) from jsonb_array_elements(converted_base) b where b->>'kind'<>'flower')),
    -- A converted past-exam flower replaces an old leaf; it must not also
    -- substitute for a subsequently revoked, previously required boss flower.
    flower_floor=g.flower_floor+
      (select count(*) from jsonb_array_elements(converted_base) b where b->>'kind'='flower')-
      (select count(*) from jsonb_array_elements(g.baseline) b where b->>'kind'='flower')
    where user_id=uid and course_id=p_course_id returning * into g;
  else update public.garden_growth set reward_version=2 where user_id=uid and course_id=p_course_id returning * into g;
  end if;
 end if;
 -- Mark historical milestone flowers as part of an already-grown tree's baseline.
 -- This does not replay growth or change earned pet/unlock timestamps.
 if g.user_id is not null and g.foundation_reward_version<1 then
  select coalesce(jsonb_agg(v),'[]'::jsonb) into converted_base
  from jsonb_array_elements(result) v
  where v->>'sourceType'='foundation' and v->>'kind'='flower'
   and (v->>'earnedAt' is null or (v->>'earnedAt')::timestamptz <= (select activated_at from public.foundation_milestone_policy where id))
   and not exists(select 1 from jsonb_array_elements(g.baseline) b where b->>'id'=v->>'id');
  g.baseline:=g.baseline||converted_base;
  for a in select value from jsonb_array_elements(converted_base) loop
   if not exists(select 1 from jsonb_array_elements(g.reward_order) b where b->>'id'=a->>'id') then g.reward_order:=g.reward_order||jsonb_build_array(a);end if;
  end loop;
  update public.garden_growth set baseline=g.baseline,reward_order=g.reward_order,foundation_reward_version=1
   where user_id=uid and course_id=p_course_id returning * into g;
 end if;
 if (leaves>=44 and flowers>=10) or (g.user_id is not null and leaves>=g.leaf_floor and flowers>=g.flower_floor) then
  if g.user_id is null then
   insert into public.garden_growth(user_id,course_id,baseline,reward_order,reward_version) values(uid,p_course_id,result,result,2) returning * into g;
  end if;
  select count(*) filter(where v->>'kind'<>'flower'),count(*) filter(where v->>'kind'='flower') into new_leaves,new_flowers
   from jsonb_array_elements(result) v where not exists(select 1 from jsonb_array_elements(g.baseline) b where b->>'id'=v->>'id');
  ord:=g.reward_order;
  for a in select value from jsonb_array_elements(result) loop
   if not exists(select 1 from jsonb_array_elements(ord) b where b->>'id'=a->>'id') then ord:=ord||jsonb_build_array(a);end if;
  end loop;
  if (new_leaves>=12 or new_flowers>=3) and g.pet_unlocked_at is null then g.pet_unlocked_at:=now();end if;
  if p_action='seen' and g.seen_at is null then g.seen_at:=now();end if;
  update public.garden_growth set reward_order=ord,pet_unlocked_at=g.pet_unlocked_at,seen_at=g.seen_at
   where user_id=uid and course_id=p_course_id and (reward_order is distinct from ord or pet_unlocked_at is distinct from g.pet_unlocked_at or seen_at is distinct from g.seen_at);
  select exists(select 1 from public.garden_growth where user_id=uid and pet_unlocked_at is not null) into pet;
  item_keys:=public.garden_unlock_items(p_course_id,new_leaves,new_flowers);
  return jsonb_build_object('unlockedItems',item_keys,'level',2,'petUnlocked',pet,'seen',g.seen_at is not null,'baseline',g.baseline,'order',ord,'newLeaves',new_leaves,'newFlowers',new_flowers);
 end if;
 return jsonb_build_object('level',1);
end$function$;
revoke all on function public.garden_growth(text,text) from public, anon, authenticated, service_role;
grant execute on function public.garden_growth(text,text) to postgres;
grant execute on function public.garden_growth(text,text) to authenticated;
grant execute on function public.garden_growth(text,text) to service_role;

notify pgrst, 'reload schema';
commit;
