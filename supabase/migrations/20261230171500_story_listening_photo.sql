-- Extend both series without changing existing listening history, RPC grants,
-- retention, ownership, subscription checks or the administrator MFA requirement.
alter table story_metrics.sessions
  drop constraint sessions_episode_check,
  drop constraint sessions_check,
  add constraint sessions_episode_check check (episode in (
    'mystere-1','mystere-2','mystere-3','mystere-4','mystere-5','ines',
    'nuit-1','nuit-2','nuit-3','nuit-4','nuit-5','nuit-6','photo-1','photo-2','photo-3','photo-4','photo-5','photo-6'
  )),
  add constraint sessions_check check (
    case when kind='play' then seconds between 3 and 86400
         else seconds=0 and not completed
           and episode in ('mystere-4','mystere-5','nuit-4','nuit-5','nuit-6','photo-4','photo-5','photo-6') end
  );

create or replace function story_metrics.record_event(
  p_episode text, p_child uuid, p_play uuid, p_seconds integer,
  p_duration integer, p_covered integer, p_event text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid := auth.uid();
  v_premium boolean := p_episode in ('mystere-4','mystere-5','nuit-4','nuit-5','nuit-6','photo-4','photo-5','photo-6');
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
  if p_episode is null or p_episode not in (
       'mystere-1','mystere-2','mystere-3','mystere-4','mystere-5','ines',
       'nuit-1','nuit-2','nuit-3','nuit-4','nuit-5','nuit-6','photo-1','photo-2','photo-3','photo-4','photo-5','photo-6'
     )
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

create or replace function story_metrics.report(p_days integer) returns jsonb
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
      episode in ('mystere-4','mystere-5','nuit-4','nuit-5','nuit-6','photo-4','photo-5','photo-6') as premium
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
