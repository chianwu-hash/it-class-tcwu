-- Preserve original publisher formula images in positioned rich content.
begin;
set local lock_timeout='4s';
do $$begin if not exists(select from pg_proc where oid='public.quiz_valid_content(jsonb)'::regprocedure and md5(replace(prosrc,chr(13),'')) in ('d49c9d32f1e101405d64347a1ff0f4e6','a637670da25633adb3612efea0c34344')) then raise exception 'INLINE_MEDIA_BASELINE_CHANGED';end if;end$$;
do $$begin if not exists(select from pg_proc where oid='public.quiz_valid_runs(jsonb,jsonb)'::regprocedure and md5(replace(prosrc,chr(13),'')) in ('4123f0a8d077af643d62e7e67ed04036','f603e315781396b2832771fcb8c79fc6')) then raise exception 'INLINE_RUNS_BASELINE_CHANGED';end if;end$$;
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
   if jsonb_typeof(r->'media_index') is distinct from 'number' or (r->>'media_index') !~ '^([0-9]|[12][0-9]|3[01])$'
    or jsonb_typeof(r->'width') is distinct from 'number'
    or exists(select 1 from jsonb_object_keys(r) k where k not in ('type','media_index','width')) then return false; end if;
   idx:=(r->>'media_index')::integer; w:=(r->>'width')::numeric;
   if media->idx->>'kind' is distinct from 'image' or w<12 or w>800 then return false; end if;
  else return false; end if;
 end loop;
 return true;
end $function$;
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
 if jsonb_array_length(c->'media')>(case when c ? 'layout' then 32 else 8 end) then return false; end if;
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
  if jsonb_array_length(c->'media')>8 then
   for m in select value from jsonb_array_elements(c->'media') with ordinality a(value,n) loop
    if m->>'kind'<>'image' then return false;end if;
   end loop;
   if exists(select 1 from jsonb_array_elements(c->'media') with ordinality a(value,n)
    where not exists(select 1 from jsonb_path_query(c->'layout','$.** ? (@.type == "image")') r where r->>'media_index'=(a.n-1)::text)) then return false;end if;
  end if;
 end if;
 return true;
end $function$;
commit;
