-- Synthetic accounts and classes are rolled back at the end of the test.
begin;
do $test$
declare
 director_id uuid:=gen_random_uuid(); teacher_id_test uuid:=gen_random_uuid(); student_user uuid:=gen_random_uuid();
 school_id uuid:=gen_random_uuid(); class_id_test uuid:=gen_random_uuid(); second_class uuid:=gen_random_uuid(); pupil_id uuid:=gen_random_uuid();
 keep_id uuid:=gen_random_uuid(); other_school uuid:=gen_random_uuid(); outside_id uuid:=gen_random_uuid();
 invite jsonb; request jsonb; snapshot jsonb;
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
 insert into public.quran_access_invitations(organization_id,email,display_name,role,token_hash,status,expires_at,accepted_at)
 values(school_id,'qa-'||teacher_id_test||'@example.invalid','Nom invitation test','teacher',gen_random_uuid()::text,'accepted',now()+interval '1 day',now());
 perform set_config('request.jwt.claims',jsonb_build_object('sub',director_id,'role','authenticated','aal','aal1')::text,true);
 snapshot:=public.quran_school('snapshot',jsonb_build_object('organization',school_id));
 assert snapshot#>>'{teachers,0,name}'='Nom invitation test';
 invite:=public.quran_portal('invite',jsonb_build_object('organization',school_id,'student',pupil_id,'email','qa-'||student_user||'@example.invalid','name','Élève test'));
 request:=jsonb_build_object('organization',school_id,'classId',class_id_test,'revision',0);
 begin perform public.quran_school('archive_class',request||jsonb_build_object('classId',outside_id));raise exception 'Scope check failed';exception when insufficient_privilege then null;end;
 begin perform public.quran_school('archive_class',request||'{"revision":7}');raise exception 'Revision check failed';exception when serialization_failure then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',teacher_id_test,'role','authenticated')::text,true);
 begin perform public.quran_school('archive_class',request);raise exception 'Role check failed';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',director_id,'role','authenticated')::text,true);
 assert (public.quran_school('archive_class',request)->>'archived')::boolean;
 assert (public.quran_school('archive_class',request)->>'archived')::boolean;
 snapshot:=public.quran_school('snapshot',jsonb_build_object('organization',school_id));
 assert jsonb_array_length(snapshot->'classes')=1 and snapshot#>>'{classes,0,id}'=second_class::text and snapshot#>>'{classes,0,students,0,id}'=keep_id::text;
 assert exists(select 1 from public.quran_platform_students where id=pupil_id and not is_active and learning->>'test'='1');
 assert exists(select 1 from public.quran_access_invitations where id=(invite->>'id')::uuid and status='revoked');
 assert (select count(*)=1 from public.quran_audit where organization_id=school_id and action='archive_class');
 assert exists(select 1 from public.quran_platform_classes where id=outside_id and is_active);
 begin perform public.quran_portal('invite',jsonb_build_object('organization',school_id,'student',pupil_id,'email','qa@example.invalid'));raise exception 'Archived invitation allowed';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',student_user,'role','authenticated')::text,true);
 assert not public.quran_student_access(pupil_id);
end $test$;
rollback;
