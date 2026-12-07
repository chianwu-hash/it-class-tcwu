-- Disable publisher sources that exceed eight inline images before rollback.
begin;
set local lock_timeout='4s';
lock table public.quiz_pool_study_sources in share row exclusive mode;
do $$begin
 if exists(select 1 from public.quiz_pool_study_sources s where s.enabled and exists(
  select 1 from jsonb_path_query(s.question,'$.**.media') m
  where case when jsonb_typeof(m)='array' then jsonb_array_length(m)>8 else false end))
 then raise exception 'DISABLE_INLINE_MEDIA_SOURCES_BEFORE_ROLLBACK';end if;
end$$;
do $$begin
 if exists(select 1 from public.quiz_sessions s join public.quiz_versions v on v.id=s.version_id
  where s.status='open' and (s.library_visible or s.access_mode='practice') and exists(
   select 1 from jsonb_path_query(v.document,'$.**.media') m
   where case when jsonb_typeof(m)='array' then jsonb_array_length(m)>8 else false end))
 then raise exception 'CLOSE_INLINE_MEDIA_TEACHER_SESSIONS_BEFORE_ROLLBACK';end if;
end$$;
-- Retain fixed source banks and historical attempts; do not republish their
-- archived >8-image drafts under the restored legacy content contract.
CREATE OR REPLACE FUNCTION public.quiz_valid_content(c jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare m jsonb; part jsonb; row_value jsonb; cell jsonb; columns integer; total_text integer:=0;
begin
 if jsonb_typeof(c) is distinct from 'object' or jsonb_typeof(c->'text') is distinct from 'string'
  or length(c->>'text')>20000 or jsonb_typeof(c->'media') is distinct from 'array' then return false; end if;
 if exists(select 1 from jsonb_object_keys(c) x where x not in ('text','media','layout')) then return false; end if;
 if jsonb_array_length(c->'media')>8 then return false; end if;
 for m in select value from jsonb_array_elements(c->'media') loop
  if m->>'kind' is null or m->>'kind' not in ('image','audio') or jsonb_typeof(m->'url') is distinct from 'string'
   or (m->>'url') !~ '^https://[^[:space:]<>]+$' or length(m->>'url')>2000
   or jsonb_typeof(m->'alt') is distinct from 'string' or length(m->>'alt')>500 then return false; end if;
  if exists(select 1 from jsonb_object_keys(m) x where x not in ('kind','url','alt')) then return false; end if;
 end loop;
 if c ? 'layout' then
  if jsonb_typeof(c->'layout') is distinct from 'array' then return false; end if;
  if jsonb_array_length(c->'layout') not between 1 and 100 then return false; end if;
  for part in select value from jsonb_array_elements(c->'layout') loop
   if jsonb_typeof(part) is distinct from 'object' then return false; end if;
   if part->>'type'='paragraph' then
    if not public.quiz_valid_runs(part->'runs',c->'media') or exists(select 1 from jsonb_object_keys(part) k where k not in ('type','runs')) then return false; end if;
    select total_text+coalesce(sum(length(r->>'text')),0) into total_text from jsonb_array_elements(part->'runs') r where r->>'type'='text';
   elsif part->>'type'='table' then
    if jsonb_typeof(part->'rows') is distinct from 'array' or exists(select 1 from jsonb_object_keys(part) k where k not in ('type','rows')) then return false; end if;
    if jsonb_array_length(part->'rows') not between 1 and 30 then return false; end if;
    columns:=null;
    for row_value in select value from jsonb_array_elements(part->'rows') loop
     if jsonb_typeof(row_value) is distinct from 'array' then return false; end if;
     if jsonb_array_length(row_value) not between 1 and 12 or (columns is not null and jsonb_array_length(row_value)<>columns) then return false; end if;
     columns:=jsonb_array_length(row_value);
     for cell in select value from jsonb_array_elements(row_value) loop
      if not public.quiz_valid_runs(cell,c->'media') then return false; end if;
      select total_text+coalesce(sum(length(r->>'text')),0) into total_text from jsonb_array_elements(cell) r where r->>'type'='text';
     end loop;
    end loop;
   else return false; end if;
  end loop;
  if total_text>20000 then return false; end if;
 end if;
 return true;
end $function$;
CREATE OR REPLACE FUNCTION public.quiz_valid_runs(runs jsonb, media jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare r jsonb; idx integer; w numeric;
begin
 if jsonb_typeof(runs) is distinct from 'array' then return false; end if;
 if jsonb_array_length(runs)>200 then return false; end if;
 for r in select value from jsonb_array_elements(runs) loop
  if jsonb_typeof(r) is distinct from 'object' then return false; end if;
  if r->>'type'='text' then
   if jsonb_typeof(r->'text') is distinct from 'string' or length(r->>'text')>20000
    or exists(select 1 from jsonb_object_keys(r) k where k not in ('type','text')) then return false; end if;
  elsif r->>'type'='image' then
   if jsonb_typeof(r->'media_index') is distinct from 'number' or (r->>'media_index') !~ '^[0-7]$'
    or jsonb_typeof(r->'width') is distinct from 'number'
    or exists(select 1 from jsonb_object_keys(r) k where k not in ('type','media_index','width')) then return false; end if;
   idx:=(r->>'media_index')::integer; w:=(r->>'width')::numeric;
   if media->idx->>'kind' is distinct from 'image' or w<12 or w>800 then return false; end if;
  else return false; end if;
 end loop;
 return true;
end $function$;
commit;
