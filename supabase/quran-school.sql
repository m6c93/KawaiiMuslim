-- Apply after quran-classroom-reliability.sql. School data stays organization-scoped.
begin;
create or replace function public.quran_school(action text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare org uuid := (payload->>'organization')::uuid; target uuid; cls uuid;
 current_class public.quran_platform_classes%rowtype;
 new_name text; previous_name text;
begin
 if auth.uid() is null or not public.quran_user_active() or not public.quran_manage(org) then
  raise exception 'Accès direction requis.' using errcode='42501';
 end if;
 if not exists(select 1 from public.quran_licenses where organization_id=org and plan in ('school','association')) then
  raise exception 'Cet espace est réservé aux écoles.' using errcode='42501';
 end if;
 if not public.quran_admin() and not public.quran_license_active(org) then
  raise exception 'L’accès à cette école doit être activé.' using errcode='42501';
 end if;
 if action='snapshot' then
  return jsonb_build_object(
   'name',(select name from public.quran_organizations where id=org),
   'teachers',coalesce((select jsonb_agg(jsonb_build_object('id',m.profile_id,'name',coalesce(
     nullif(btrim(p.full_name),''),
     (select btrim(i.display_name) from public.quran_access_invitations i
      where i.organization_id=m.organization_id and i.role='teacher' and i.status='accepted'
       and lower(i.email)=lower(p.email) and nullif(btrim(i.display_name),'') is not null
      order by i.accepted_at desc nulls last,i.id desc limit 1),
     nullif(btrim(p.email),'')),'email',p.email))
    from public.quran_organization_members m join public.profiles p on p.id=m.profile_id
    where m.organization_id=org and m.role='teacher' and m.is_active),'[]'::jsonb),
   'classes',coalesce((select jsonb_agg(public.quran_class_document(c.id)||jsonb_build_object('teacherId',c.teacher_id))
    from public.quran_platform_classes c where c.organization_id=org and c.is_active),'[]'::jsonb),
   'invites',coalesce((select jsonb_agg(jsonb_build_object('name',display_name,'email',email))
    from public.quran_access_invitations where organization_id=org and role='teacher' and status='pending' and expires_at>now()),'[]'::jsonb));
 elsif action='rename_student' then
  cls := (payload->>'classId')::uuid;
  target := (payload->>'studentId')::uuid;
  new_name := regexp_replace(payload->>'name','^[[:space:] ]+|[[:space:] ]+$','','g');
  if jsonb_typeof(payload->'name') is distinct from 'string' or
     char_length(new_name) not between 1 and 60 or new_name ~ '[[:cntrl:]]' then
   raise exception 'Saisissez un prénom de 1 à 60 caractères.' using errcode='22023';
  end if;
  perform 1 from public.quran_platform_classes where id=cls and organization_id=org and is_active for update;
  if not found then raise exception 'Classe inaccessible.' using errcode='42501'; end if;
  select display_name into previous_name from public.quran_platform_students
   where id=target and class_id=cls and organization_id=org and is_active for update;
  if not found then raise exception 'Élève inaccessible.' using errcode='42501'; end if;
  if previous_name is distinct from new_name then
   if previous_name is distinct from (payload->>'previousName') then
    raise exception 'Le prénom a déjà changé. Fermez cette fenêtre et actualisez la fiche.' using errcode='40001';
   end if;
   update public.quran_platform_students set display_name=new_name where id=target;
   update public.quran_platform_classes set revision=revision+1 where id=cls;
   insert into public.quran_audit(organization_id,actor_id,action,detail)
    values(org,auth.uid(),'rename_student',jsonb_build_object('class',cls,'student',target));
  end if;
  return jsonb_build_object('name',new_name,'class',public.quran_class_document(cls));
 elsif action='archive_class' then
  cls := (payload->>'classId')::uuid;
  select * into current_class from public.quran_platform_classes
   where id=cls and organization_id=org for update;
  if not found then raise exception 'Classe inaccessible.' using errcode='42501'; end if;
  if not current_class.is_active then return jsonb_build_object('archived',true); end if;
  if current_class.revision is distinct from (payload->>'revision')::bigint then
   raise exception 'Cette classe a changé. Actualisez la liste et confirmez à nouveau.' using errcode='40001';
  end if;
  update public.quran_access_invitations i set status='revoked'
   where i.organization_id=org and i.role='student' and i.status='pending' and exists (
    select 1 from public.quran_platform_students s where s.id=i.student_id and s.class_id=cls and s.organization_id=org);
  update public.quran_platform_students set is_active=false
   where class_id=cls and organization_id=org and is_active;
  update public.quran_platform_classes set is_active=false,revision=revision+1 where id=cls and organization_id=org;
  insert into public.quran_audit(organization_id,actor_id,action,detail)
   values(org,auth.uid(),'archive_class',jsonb_build_object('class',cls));
  return jsonb_build_object('archived',true);
 elsif action='reassign' then
  target:=(payload->>'teacherId')::uuid;cls:=(payload->>'classId')::uuid;
  perform 1 from public.quran_organization_members where organization_id=org and profile_id=target and role='teacher' and is_active for update;
  if not found then raise exception 'Professeur actif de cette école requis.' using errcode='42501';end if;
  update public.quran_platform_classes set teacher_id=target,revision=revision+1 where id=cls and organization_id=org and is_active;
  if not found then raise exception 'Classe inaccessible.' using errcode='42501';end if;
  insert into public.quran_audit(organization_id,actor_id,action,detail) values(org,auth.uid(),'reassign_class',jsonb_build_object('class',cls,'teacher',target));
  return jsonb_build_object('saved',true);
 end if;
 raise exception 'Action inconnue.';
end $$;
revoke all on function public.quran_school(text,jsonb) from public,anon;
grant execute on function public.quran_school(text,jsonb) to authenticated;
commit;
