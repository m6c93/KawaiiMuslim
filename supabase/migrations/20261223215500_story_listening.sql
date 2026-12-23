-- A single row per playback, updated with cumulative values. Page openings for
-- episodes 4/5 are separate, so they never enter the listening averages.
create schema story_metrics;
revoke all on schema story_metrics from public, anon, authenticated;
grant usage on schema story_metrics to authenticated;

create table story_metrics.sessions (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  child_id uuid references public.child_profiles(id) on delete cascade,
  play_id uuid not null,
  episode text not null check (episode in ('mystere-1','mystere-2','mystere-3','mystere-4','mystere-5','ines')),
  started_on date not null default (now() at time zone 'Europe/Paris')::date,
  kind text not null check (kind in ('play','opened','blocked')),
  seconds integer not null,
  completed boolean not null,
  primary key (owner_id,play_id),
  check (case when kind='play' then seconds between 3 and 86400
         else seconds=0 and not completed and episode in ('mystere-4','mystere-5') end)
);
create index story_metrics_day on story_metrics.sessions(started_on);
create index story_metrics_child on story_metrics.sessions(child_id);
alter table story_metrics.sessions enable row level security;
revoke all on table story_metrics.sessions from public, anon, authenticated;
create policy no_direct_access on story_metrics.sessions as restrictive
  for all to authenticated, anon using (false) with check (false);

-- Only the restricted routines below run with the table owner's privileges.
-- No caller-supplied parent, timestamps, role, or entitlement is trusted.
create function story_metrics.record_event(
  p_episode text, p_child uuid, p_play uuid, p_seconds integer,
  p_duration integer, p_covered integer, p_event text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid := auth.uid();
  v_premium boolean := p_episode in ('mystere-4','mystere-5');
  v_play boolean := p_event in ('progress','ended');
  v_access boolean;
  v_kind text;
  v_day date := (now() at time zone 'Europe/Paris')::date;
begin
  if v_owner is null or not exists (
    select from public.profiles where id=v_owner and role='parent' and is_active
  ) then return; end if;
  if p_child is not null and not exists (
    select from public.child_profiles where id=p_child and parent_id=v_owner
  ) then return; end if;
  if p_episode is null or p_episode not in ('mystere-1','mystere-2','mystere-3','mystere-4','mystere-5','ines')
     or p_play is null or p_event is null or p_event not in ('progress','ended','blocked','opened')
     or p_seconds is null or p_duration is null or p_covered is null then return; end if;
  if v_play then
    if p_seconds not between 3 and 86400 or p_duration not between 3 and 3600
       or p_covered not between 0 and least(p_duration,p_seconds::bigint+1)
       then return; end if;
  elsif not v_premium or p_seconds<>0 or p_duration<>0 or p_covered<>0 then
    return;
  end if;
  if v_premium then
    select exists (
      select from public.get_family_subscription()
      where status in ('active','trialing','past_due')
        and (current_period_end is null or current_period_end > now())
    ) into v_access;
    if v_access = (p_event='blocked') then return; end if;
  end if;
  v_kind := case when v_play then 'play' else p_event end;
  -- Bound the number of new records per family, without blocking updates.
  if not exists (select from story_metrics.sessions where owner_id=v_owner and play_id=p_play)
     and (select count(*) from story_metrics.sessions where owner_id=v_owner and started_on=v_day) >= 300
     then return; end if;
  insert into story_metrics.sessions as stored
    (owner_id,child_id,play_id,episode,kind,seconds,completed)
  values (v_owner,p_child,p_play,p_episode,v_kind,p_seconds,
    p_event='ended' and p_covered * 10 >= p_duration * 9)
  on conflict (owner_id, play_id) do update
    set seconds=greatest(stored.seconds,excluded.seconds),
        completed=stored.completed or excluded.completed
  where stored.kind='play' and excluded.kind='play'
    and stored.child_id is not distinct from excluded.child_id
    and stored.episode=excluded.episode
    and (stored.seconds<excluded.seconds or (excluded.completed and not stored.completed));
end;
$$;

create function story_metrics.report(p_days integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_start date;
  v_result jsonb;
begin
  if not coalesce(public.is_admin(),false) or (auth.jwt()->>'aal') is distinct from 'aal2' then
    raise exception 'Administration et double authentification requises' using errcode='42501';
  end if;
  if p_days is null or p_days not in (1,7,30,90) then
    raise exception 'Période invalide' using errcode='22023';
  end if;
  v_start := (now() at time zone 'Europe/Paris')::date - (p_days-1);
  with events as (
    select episode, (owner_id,child_id) as listener, seconds, completed, kind,
      episode in ('mystere-4','mystere-5') as premium
    from story_metrics.sessions where started_on>=v_start
  ), counts as (
    select episode,
      count(distinct listener) filter (where kind='play') as listeners,
      count(*) filter (where kind='play') as plays,
      round(avg(seconds) filter (where kind='play'),1) as avg_seconds,
      count(*) filter (where completed) as completed,
      count(distinct listener) filter (where premium) as premium_reached,
      count(distinct listener) filter (where kind='blocked') as premium_blocked,
      count(distinct listener) filter (where premium and kind='play') as premium_listeners
    from events group by grouping sets ((), (episode))
  )
  select jsonb_build_object(
    'since', v_start::timestamp at time zone 'Europe/Paris', 'as_of', now(),
    'total',(select to_jsonb(c)-'episode' from counts c where episode is null),
    'episodes',coalesce((select jsonb_agg(to_jsonb(c) order by episode) from counts c
                         where episode is not null),'[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;

create function public.track_story_listening(
  p_episode text, p_child uuid, p_play uuid, p_seconds integer,
  p_duration integer, p_covered integer, p_event text
) returns void language sql security invoker set search_path = '' as $$
  select story_metrics.record_event(p_episode,p_child,p_play,p_seconds,p_duration,p_covered,p_event);
$$;
create function public.admin_story_stats(p_days integer) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select story_metrics.report(p_days);
$$;

revoke all on all functions in schema story_metrics from public, anon, authenticated;
grant execute on function story_metrics.record_event(text,uuid,uuid,integer,integer,integer,text),
  story_metrics.report(integer) to authenticated;
revoke all on function public.track_story_listening(text,uuid,uuid,integer,integer,integer,text),
  public.admin_story_stats(integer) from public, anon, authenticated;
grant execute on function public.track_story_listening(text,uuid,uuid,integer,integer,integer,text),
  public.admin_story_stats(integer) to authenticated;

-- Daily purge, independent of application traffic. The report uses Paris days.
select cron.schedule('story-metrics-retention', '10 0 * * *',
  $job$delete from story_metrics.sessions where started_on < (now() at time zone 'Europe/Paris')::date - 89$job$);
notify pgrst, 'reload schema';
