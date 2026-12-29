-- Anonymous counter, never a row per person. Every dimension has a fixed vocabulary.
create schema aya_metrics;
revoke all on schema aya_metrics from public, anon, authenticated;
grant usage on schema aya_metrics to anon, authenticated;
create table aya_metrics.daily (
  day date not null,
  source text not null,
  step text not null,
  total bigint not null check (total > 0),
  primary key (day,source,step)
);
alter table aya_metrics.daily enable row level security;
revoke all on aya_metrics.daily from public, anon, authenticated;

create function aya_metrics.record(p_source text,p_step text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_source is null or p_step is null or p_source not in
    ('instagram','tiktok','youtube','bio','accueil','boutique','partenaire','qr','direct','partage','appli')
    or p_step not in ('view_1','view_2','view_3','start_1','start_2','start_3','finish_1','finish_2','finish_3','read_1','read_2','read_3','offer_4','trial_click')
    then raise exception 'Unsupported category' using errcode = '22023';
  end if;
  insert into aya_metrics.daily as d(day,source,step,total)
  values ((now() at time zone 'Europe/Paris')::date,p_source,p_step,1)
  on conflict (day,source,step) do update set total=d.total+1;
end;
$$;

create function aya_metrics.report(p_days integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(),false) or (auth.jwt()->>'aal') is distinct from 'aal2' then
    raise exception 'Admin and MFA required' using errcode='42501';
  end if;
  if p_days is null or p_days not in (7,30,90) then raise exception 'Invalid period'; end if;
  return coalesce((select jsonb_object_agg(source,steps) from (
    select source,jsonb_object_agg(step,total) as steps from (
      select source,step,sum(total) as total from aya_metrics.daily
      where day >= (now() at time zone 'Europe/Paris')::date - (p_days-1)
      group by source,step
    ) totals group by source
  ) grouped),'{}'::jsonb);
end;
$$;

create function public.track_aya_event(p_source text,p_step text)
returns void language sql security invoker set search_path = '' as $$
  select aya_metrics.record(p_source,p_step);
$$;
create function public.admin_aya_daily(p_days integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select aya_metrics.report(p_days);
$$;
revoke all on all functions in schema aya_metrics from public, anon, authenticated;
revoke all on function public.track_aya_event(text,text),public.admin_aya_daily(integer) from public, anon, authenticated;
grant execute on function aya_metrics.record(text,text),public.track_aya_event(text,text) to anon,authenticated;
grant execute on function aya_metrics.report(integer),public.admin_aya_daily(integer) to authenticated;
select cron.schedule('aya-daily-retention','17 0 * * *',
  $job$delete from aya_metrics.daily where day < (now() at time zone 'Europe/Paris')::date - 89$job$);
notify pgrst,'reload schema';
