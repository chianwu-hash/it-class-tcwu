-- Preserve embedded diagram labels in new grade 9 science self-practice attempts only.
-- The existing grade 3 list, personal ownership check, shuffle flags and saved attempts stay intact.
begin;
do $migration$
declare
  target regprocedure := 'public.quiz_action_before_learning(text,jsonb)'::regprocedure;
  current_definition text := pg_get_functiondef(target);
  old_expression constant text := replace($fragment$d#>>'{catalog,course_id}'='115-1-hanlin-g3-math'
      and encode(sha256(convert_to(q->>'id','UTF8')),'hex') in (
        '114571f75965c807475290e2635bbd8336d5fcbbb031ffd59ad608cb17c55410',
        '136c6be87a582ce3be364b480dd757286549ab61eb7953d50a7198b18e66d1b6',
        '19d43389f1fbafae5a533b81849503c64dd5fa07a3dcd3e9efb630379090fe1a',
        '60b42fad6780cf6bf3133d381b946fd28eae7208664cd93d16335aa5c2963106',
        '6aa3a87f795a65e9becbf9a707695b4d628a778f9ef0302705a99960b0c4a339',
        '6e119261ee395e3d22f7123e76098359e46553874e18d76d3c8088568c425864',
        'aae6836c78e873cae348f2877c6ac9ba51894971c9072d8c2b13414ea4425326',
        'ad5ce4eb2e3d859a9d1e3be7939ad6461e46868499165aded61503b1295f549a',
        'bb95b51ec8f71a36a0aa3c0c426580e9e4d15aaf1c2943d45be52e7ea960d4f6',
        'ccf37befa44af8de2e1fd42b474f2eb2df84655d54a1ad6f0347b0bb63e923cf',
        'ec36c24eae48edcc3fe797a281085bc464aafc9886742f0e7814e977eba953d0',
        'f77b08b52e8d3281c058206b10040f2d37d72dc50cce7628cd14ae6d6aceef5e'
      )$fragment$,chr(13),'');
  fixed_expression constant text := replace($fragment$((d#>>'{catalog,course_id}'='115-1-hanlin-g3-math'
      and encode(sha256(convert_to(q->>'id','UTF8')),'hex') in (
        '114571f75965c807475290e2635bbd8336d5fcbbb031ffd59ad608cb17c55410',
        '136c6be87a582ce3be364b480dd757286549ab61eb7953d50a7198b18e66d1b6',
        '19d43389f1fbafae5a533b81849503c64dd5fa07a3dcd3e9efb630379090fe1a',
        '60b42fad6780cf6bf3133d381b946fd28eae7208664cd93d16335aa5c2963106',
        '6aa3a87f795a65e9becbf9a707695b4d628a778f9ef0302705a99960b0c4a339',
        '6e119261ee395e3d22f7123e76098359e46553874e18d76d3c8088568c425864',
        'aae6836c78e873cae348f2877c6ac9ba51894971c9072d8c2b13414ea4425326',
        'ad5ce4eb2e3d859a9d1e3be7939ad6461e46868499165aded61503b1295f549a',
        'bb95b51ec8f71a36a0aa3c0c426580e9e4d15aaf1c2943d45be52e7ea960d4f6',
        'ccf37befa44af8de2e1fd42b474f2eb2df84655d54a1ad6f0347b0bb63e923cf',
        'ec36c24eae48edcc3fe797a281085bc464aafc9886742f0e7814e977eba953d0',
        'f77b08b52e8d3281c058206b10040f2d37d72dc50cce7628cd14ae6d6aceef5e'
      )) or (
        d#>>'{catalog,course_id}'='115-2-g9-publisher-science'
        and encode(sha256(convert_to(q->>'id','UTF8')),'hex') in (
          '00a65cb399c5b251ac16574df1b6bb39fc845a3e08cf4e837156da508fd9b303',
          '2df20b0b26f731074d806a53ecf5816a430fbfc56cd4218b1f20128a018cb2f8',
          '572f2d9b6a22f63bbe23a6a4b948e54f1432fedc92dd34b2f8163c29d3d9f1d5',
          '6ac453d40c9566e4734f2cb0facad004d1aabcdf2dc226f6d39aab2fd52fd97b',
          '836b018243adabe69506e681ff9fd5472a64d53c65f223c023a8dae857d87c73',
          '860d1e99f66adc33d42b9f9fdb169d74b7b5dea15e2bf6e2167a44d87ca0d2ad',
          '90c960b27d6bfb8a414a85cecb5ddba611422d76f4670ece736b259dfa4cf8a5',
          'caf4f1fd87dc5395f21dab8cfdb92cf6ff5ea6de759a08ca7e1013baf240aa25',
          'e9c7714dcbee667d186ae9b7c4dc2c653fc02ca9d023239b9eb5d42a4dbf9951'
        )
      ))$fragment$,chr(13),'');
  observed text := md5(current_definition);
  before_acl aclitem[];
  before_owner oid;
begin
  if observed = '9f6c832afa794e76f236fc3dfa3f922c' then return; end if;
  if observed is distinct from '9149816f957142b1a9b194d9e2510dea' then raise exception 'fixed_option_order_unexpected_baseline'; end if;
  if (length(current_definition)-length(replace(current_definition,old_expression,''))) <> length(old_expression)
    then raise exception 'fixed_option_order_fragment_not_unique'; end if;
  select p.proacl,p.proowner into before_acl,before_owner from pg_proc p where p.oid=target;
  execute replace(current_definition,old_expression,fixed_expression);
  if md5(pg_get_functiondef(target)) is distinct from '9f6c832afa794e76f236fc3dfa3f922c' or not exists(
    select 1 from pg_proc p where p.oid=target and p.proacl is not distinct from before_acl and p.proowner=before_owner
  ) then raise exception 'fixed_option_order_postcondition'; end if;
end $migration$;
commit;
