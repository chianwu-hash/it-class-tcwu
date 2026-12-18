-- Only the designated partner can switch between the two assigned seats.
begin;
do $guard$
declare current_hash text := md5(pg_get_functiondef('public.switch_test_identity(text)'::regprocedure));
begin
 if current_hash='8756a1cd06f6ab606cff22360f98911e' then return; end if;
 if current_hash<>'ff4a40f65e7236d148a0d3ef28b348cf' then raise exception 'test_identity_source_changed'; end if;
 execute $definition$CREATE OR REPLACE FUNCTION public.switch_test_identity(p_grade text DEFAULT NULL::text)
 RETURNS TABLE(class_code text, seat_no smallint, display_name text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 caller_id uuid := auth.uid();
 caller_mail text;
 target_seat smallint;
mail constant text:='chianwu@apps.ntpc.edu.tw'; n integer; target_class text; target_name text;
begin
 if caller_id is null then
  raise exception 'not_test_account' using errcode='42501';
 end if;
 select lower(u.email) into caller_mail from auth.users u
 where u.id=caller_id and u.email_confirmed_at is not null;
 if caller_mail is null then
  raise exception 'not_test_account' using errcode='42501';
 end if;

 if encode(sha256(convert_to(caller_id::text,'UTF8')),'hex')='569f5868dd81ba72b0dc9eb171bbe3cd7c89ca9d322a37850c68a6eec4ebf7c9' then
  if p_grade is not null then
   case p_grade
    when 'grade3' then target_class:='301'; target_seat:=30;
    when 'grade6' then target_class:='609'; target_seat:=31;
    else raise exception 'invalid_grade';
   end case;
   if p_grade='grade6' and (
    exists(select from public.class_card_students c
           where c.course_id='grade6-115-1' and c.class_code=target_class and c.seat_no=target_seat)
    or exists(select from public.student_profiles p
              where p.class_code=target_class and p.seat_no=target_seat and p.user_id<>caller_id)
   ) then raise exception 'test_identity_not_ready'; end if;

   -- The unique enrollment constraint also protects the target seat on concurrent writes.
   update public.student_enrollments e set class_code=target_class, seat_no=target_seat
   where e.school_year=115 and e.email=caller_mail
     and (e.class_code,e.seat_no) in (('301',30),('609',31));
   if not found then raise exception 'test_identity_not_ready'; end if;
  end if;
  return query select e.class_code::text,e.seat_no::smallint,e.display_name::text
   from public.student_enrollments e where e.school_year=115 and e.email=caller_mail
   and (e.class_code,e.seat_no) in (('301',30),('609',31));
  if not found then raise exception 'test_identity_not_ready'; end if;
  return;
 end if;

 if caller_mail<>mail then
  raise exception 'not_test_account' using errcode='42501';
 end if;
 if p_grade is not null then
  if p_grade='grade3' then
   target_class:='307';
   select trim(c.display_name) into target_name from public.class_card_students c
    where c.course_id='grade3-115-1' and c.class_code='307' and c.seat_no=30 and c.active;
  elsif p_grade='grade4' then target_class:='407';target_name:=U&'\5433\5C0F\8B19';
  elsif p_grade='grade6' then target_class:='609';target_name:=U&'\5433\5C0F\8B19';
  elsif p_grade='grade9' then target_class:='922';target_name:=U&'\5433\5C0F\8B19';
  else raise exception 'invalid_grade';end if;
  if target_name is null then raise exception 'test_identity_not_ready';end if;
  update public.student_enrollments e set class_code=target_class,display_name=target_name
   where e.school_year=115 and e.email=mail and e.seat_no=30 and e.class_code in('307','407','609','922');
  get diagnostics n=row_count;
  if n<>1 then raise exception 'test_identity_not_ready';end if;
 end if;
 return query select e.class_code::text,e.seat_no::smallint,e.display_name::text
  from public.student_enrollments e where e.school_year=115 and e.email=mail;
end $function$
$definition$;
 if md5(pg_get_functiondef('public.switch_test_identity(text)'::regprocedure))<>'8756a1cd06f6ab606cff22360f98911e'
 then raise exception 'test_identity_definition_changed'; end if;
end $guard$;
commit;
