-- Synthetic accounts and classes are rolled back at the end of the test.
begin;
do $test$
declare
 director_id uuid:=gen_random_uuid(); teacher_id_test uuid:=gen_random_uuid(); student_user uuid:=gen_random_uuid();
 school_id uuid:=gen_random_uuid(); class_id_test uuid:=gen_random_uuid(); second_class uuid:=gen_random_uuid(); pupil_id uuid:=gen_random_uuid();
 keep_id uuid:=gen_random_uuid(); other_school uuid:=gen_random_uuid(); outside_id uuid:=gen_random_uuid();
 request jsonb; snapshot jsonb;
begin
 insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
 select v,'qa-'||v||'@example.invalid',now(),'{}'::jsonb from unnest(array[director_id,teacher_id_test,student_user]) v;
 insert into public.profiles(id,email,full_name) select v,'qa-'||v||'@example.invalid','' from unnest(array[director_id,teacher_id_test,student_user]) v on conflict(id) do nothing;
 update public.profiles set full_name='' where id=teacher_id_test;
 insert into public.quran_organizations(id,name,status) values(school_id,'École test','active'),(other_school,'Autre école test','active');
 insert into public.quran_licenses(organization_id,plan,student_limit,starts_at,expires_at,status)
 values(school_id,'school',10,current_date,current_date+1,'active'),(other_school,'school',10,current_date,current_date+1,'active');
 insert into public.quran_organization_members(organization_id,profile_id,role)
 values(school_id,director_id,'manager'),(school_id,teacher_id_test,'teacher');
 insert into public.quran_platform_classes(id,organization_id,teacher_id,name)
 values(class_id_test,school_id,teacher_id_test,'Classe test'),(second_class,school_id,teacher_id_test,'Autre classe'),(outside_id,other_school,null,'Autre école');
 insert into public.quran_platform_students(id,organization_id,class_id,display_name,learning,profile_id)
 values(pupil_id,school_id,class_id_test,'Élève test','{"trees":{},"test":1}',student_user),(keep_id,school_id,second_class,'Autre élève','{}',null);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',director_id,'role','authenticated','aal','aal1')::text,true);
 request:=jsonb_build_object('organization',school_id,'classId',class_id_test,'studentId',pupil_id,'previousName','Élève test','name','  Nour-Élise  ');
 begin perform public.quran_school('rename_student',request||jsonb_build_object('classId',outside_id));raise exception 'Wrong school accepted';exception when insufficient_privilege then null;end;
 begin perform public.quran_school('rename_student',request||jsonb_build_object('studentId',keep_id));raise exception 'Wrong class accepted';exception when insufficient_privilege then null;end;
 begin perform public.quran_school('rename_student',request||'{"previousName":"Autre prénom"}');raise exception 'Concurrent name overwritten';exception when serialization_failure then null;end;
 begin perform public.quran_school('rename_student',request||'{"name":"   "}');raise exception 'Empty name accepted';exception when invalid_parameter_value then null;end;
 begin perform public.quran_school('rename_student',request||jsonb_build_object('name',repeat('A',61)));raise exception 'Long name accepted';exception when invalid_parameter_value then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',teacher_id_test,'role','authenticated')::text,true);
 begin perform public.quran_school('rename_student',request);raise exception 'Teacher granted director action';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',director_id,'role','authenticated')::text,true);
 snapshot:=public.quran_school('rename_student',request);
 assert snapshot->>'name'='Nour-Élise' and snapshot#>>'{class,students,0,name}'='Nour-Élise';
 perform public.quran_school('rename_student',request);
 assert (select revision=1 from public.quran_platform_classes where id=class_id_test);
 assert (select count(*)=1 from public.quran_audit where organization_id=school_id and action='rename_student');
 assert exists(select 1 from public.quran_platform_students where id=pupil_id and profile_id=student_user and learning->>'test'='1' and is_active);
 assert exists(select 1 from public.quran_platform_students where id=keep_id and display_name='Autre élève');
 perform set_config('request.jwt.claims',jsonb_build_object('sub',student_user,'role','authenticated')::text,true);
 assert public.quran_portal('context','{}')#>>'{students,0,name}'='Nour-Élise';
 begin perform public.quran_school('rename_student',request);raise exception 'Pupil granted director action';exception when insufficient_privilege then null;end;
end $test$;
rollback;
