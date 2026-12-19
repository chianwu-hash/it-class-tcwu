-- Limit Grade 9 access to the existing designated partner. Never create or move an enrollment on install.
begin;
do $guard$
declare
 definition text := pg_get_functiondef('public.switch_test_identity(text)'::regprocedure);
begin
 if md5(definition)='a6e28ce7c407b7795788ff57d69b41b0' then return; end if;
 if md5(definition)<>'8756a1cd06f6ab606cff22360f98911e' then raise exception 'test_identity_source_changed'; end if;
 definition := replace(definition, $old$when 'grade6' then target_class:='609'; target_seat:=31;$old$, $new$when 'grade6' then target_class:='609'; target_seat:=31;$new$ || chr(10) || $new$    when 'grade9' then target_class:='922'; target_seat:=31;$new$);
 definition := replace(definition, $old$if p_grade='grade6' and ($old$, $new$if p_grade in ('grade6','grade9') and ($new$);
 definition := replace(definition, $old$c.course_id='grade6-115-1'$old$, $new$c.course_id=p_grade||'-115-1'$new$);
 definition := replace(definition, $old$(('301',30),('609',31))$old$, $new$(('301',30),('609',31),('922',31))$new$);
 definition := replace(definition, $old$p.user_id<>caller_id$old$, $new$p.user_id is distinct from caller_id$new$);
 if md5(definition)<>'a6e28ce7c407b7795788ff57d69b41b0' then raise exception 'test_identity_replacement_changed'; end if;
 execute definition;
 if md5(pg_get_functiondef('public.switch_test_identity(text)'::regprocedure))<>'a6e28ce7c407b7795788ff57d69b41b0'
 then raise exception 'test_identity_definition_changed'; end if;
end $guard$;
commit;
