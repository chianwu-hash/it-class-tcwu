-- 九下考古卷僅限指定版本、有效期限內的私有驗收。一般學生清單、抽題配對及名冊規則保持原樣。
begin;
set local lock_timeout='5s';
set local statement_timeout='40s';
select pg_advisory_xact_lock(hashtextextended('g9-s2-private-exams',0));
do $migration$
declare def text;
begin
  def := pg_get_functiondef('public.quiz_past_action_before_drafts(text,jsonb)'::regprocedure);
  if md5(def) <> '80b2d3459324506cd1b39bac212c410b' then
    raise exception 'Unexpected source version of public.quiz_past_action_before_drafts(text,jsonb)';
  end if;
  execute replace(def, replace($before$or (paper.semester<>1 and not (
      paper.grade=9 and paper.semester=2 and qa_version is not null
    ))$before$, chr(13), ''), replace($after$or paper.semester<>1$after$, chr(13), ''));
  if md5(pg_get_functiondef('public.quiz_past_action_before_drafts(text,jsonb)'::regprocedure)) <> '62a8f2a6bdab8fb11a8b190575d6e4c1' then
    raise exception 'Unexpected replacement of public.quiz_past_action_before_drafts(text,jsonb)';
  end if;
  def := pg_get_functiondef('partner_pilot.source_allowed(text,boolean)'::regprocedure);
  if md5(def) <> '697af0615d390bdc45ed79f7bf94bff2' then
    raise exception 'Unexpected source version of partner_pilot.source_allowed(text,boolean)';
  end if;
  execute replace(def, replace($before$and s.grade=p.grade and (
    (s.enabled and (continuing or exists(select 1 from partner_pilot.allocation_specs a where a.version=p.source_version)) and (continuing or s.active_version=p.source_version))
    or (s.school_year=115 and s.semester=2 and s.grade=9 and not s.enabled and s.active_version is null
        and p.source_version=public.quiz_past_acceptance_version(s.id)
        and exists(select 1 from partner_pilot.allocation_specs a where a.version=p.source_version
                   and a.source_paper=s.id and a.document_sha=p.source_sha))
   )$before$, chr(13), ''), replace($after$and s.enabled and s.grade=p.grade and (continuing or exists(select 1 from partner_pilot.allocation_specs a where a.version=p.source_version)) and (continuing or s.active_version=p.source_version)$after$, chr(13), ''));
  if md5(pg_get_functiondef('partner_pilot.source_allowed(text,boolean)'::regprocedure)) <> '26bb60da71915052db82c85e533fbef7' then
    raise exception 'Unexpected replacement of partner_pilot.source_allowed(text,boolean)';
  end if;
  def := pg_get_functiondef('partner_pilot.claim_award(uuid)'::regprocedure);
  if md5(def) <> 'a44f8422085dfd72cf8f65705d5c7ace' then
    raise exception 'Unexpected source version of partner_pilot.claim_award(uuid)';
  end if;
  execute replace(def, replace($before$ if exists(select 1 from partner_pilot.papers pp join public.quiz_past_papers s on s.id=pp.past_meta->>'sourcePaper'
           where pp.id=r.paper and s.grade=9 and s.school_year=115 and s.semester=2 and not s.enabled)
 then return;end if;
 snap:=partner_pilot.learning_snapshot(rid);$before$, chr(13), ''), replace($after$ snap:=partner_pilot.learning_snapshot(rid);$after$, chr(13), ''));
  if md5(pg_get_functiondef('partner_pilot.claim_award(uuid)'::regprocedure)) <> '14d6ba7051b5ee3103c13e1030384ce8' then
    raise exception 'Unexpected replacement of partner_pilot.claim_award(uuid)';
  end if;

end $migration$;
commit;
