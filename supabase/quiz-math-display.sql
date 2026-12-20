-- Display-only transcriptions for approved immutable media. Content is loaded
-- separately, never stored in git. Disable a row to revert to the source image.
begin;
create table public.quiz_math_displays (
  url text primary key references public.quiz_media_assets(url),
  presentation jsonb not null check (
    jsonb_typeof(presentation)='object' and
    presentation ? 'text' and jsonb_typeof(presentation->'text')='string' and
    length(presentation->>'text') between 1 and 6000 and
    presentation - array['text','crops','options'] = '{}'::jsonb and
    octet_length(presentation::text)<=32000
  ),
  enabled boolean not null default false
);
alter table public.quiz_math_displays enable row level security;
revoke all on public.quiz_math_displays from public,anon,authenticated,service_role;

create function public.quiz_math_display(p_attempt uuid, p_room uuid, p_urls text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u text;
  v jsonb;
  original text;
  result jsonb := '{}';
begin
  if auth.uid() is null or (p_attempt is null) = (p_room is null)
      or coalesce(cardinality(p_urls),0) not between 1 and 24 then
    raise exception 'media_unavailable';
  end if;
  foreach u in array p_urls loop
    if u is null or length(u)>150 then raise exception 'media_unavailable'; end if;
    if p_room is null then
      if u !~ '^https://quiz-media\.invalid/[0-9a-f-]{36}/[a-f0-9]{64}$' then
        raise exception 'media_unavailable';
      end if;
      original := u;
    else
      if u !~ '^https://partner-media\.invalid/[a-f0-9]{64}$' then
        raise exception 'media_unavailable';
      end if;
      select m.source_url into original
        from partner_pilot.rooms r join partner_pilot.media_map m on m.paper_id=r.paper
        where r.id=p_room and m.hash=right(u,64);
    end if;
    select presentation into v from public.quiz_math_displays where url=original and enabled;
    if v is null then continue; end if;
    -- Ask the existing authorization functions, including reveal state and
    -- room membership. Never return media descriptors or a source URL.
    begin
      if p_room is null then
        if public.quiz_media_access(u,p_attempt)->>'url' is distinct from original then continue; end if;
      else
        if public.quiz_partner_pilot_media_descriptor(p_room,right(u,64))->>'url' is distinct from original then continue; end if;
      end if;
    exception when raise_exception then
      continue;
    end;
    result := result || jsonb_build_object(u,v);
  end loop;
  return result;
end $$;
revoke all on function public.quiz_math_display(uuid,uuid,text[]) from public,anon,authenticated,service_role;
grant execute on function public.quiz_math_display(uuid,uuid,text[]) to authenticated;
commit;
