begin;
create table public.google_subscriptions (
 digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
 user_id uuid not null references public.profiles(id) on delete cascade,
 encrypted_token text not null,
 product text not null check(product in ('kmw_family_1','kmw_family_2','kmw_family_3')),
 status text not null check(status in ('active','trialing','inactive')),
 cancelled boolean not null, expires_at timestamptz not null,
 checked_at timestamptz not null, attempted_at timestamptz not null default now()
);
alter table public.google_subscriptions enable row level security;
revoke all on public.google_subscriptions from public,anon,authenticated;
grant select,insert,update on public.google_subscriptions to service_role;
create function public.guard_google_purchase() returns trigger language plpgsql set search_path='' as $$
begin
 if new.user_id<>old.user_id or new.product<>old.product or new.checked_at<old.checked_at then
   raise exception 'invalid update';
 end if;
 return new;
end $$;
create trigger google_owner before update on public.google_subscriptions for each row execute function public.guard_google_purchase();
-- Retain the current Apple/Stripe resolver, including any live fixes. Keep the original
-- OID for dependent policies, triggers and RPCs.
do $$ begin
 if to_regprocedure('public.family_subscription_legacy(uuid)') is not null then raise exception 'resolver exists';end if;
 execute replace(pg_get_functiondef('public.family_subscription_for(uuid)'::regprocedure),
  'FUNCTION public.family_subscription_for(', 'FUNCTION public.family_subscription_legacy(');
end $$;
revoke all on function public.family_subscription_legacy(uuid) from public,anon,authenticated;
create or replace function public.family_subscription_for(owner uuid)
returns table(plan_code text,child_limit smallint,status text,cancel_at_period_end boolean,current_period_end timestamptz,price_id text,provider text)
language sql stable security definer set search_path='' as $$
 select * from (
   select * from public.family_subscription_legacy(owner)
   union all
   select case right(s.product,1) when '1' then 'family_1_child' when '2' then 'family_2_children' else 'family_3_children' end,
      right(s.product,1)::smallint,s.status,s.cancelled,s.expires_at,s.product,'google'::text
   from public.google_subscriptions s join public.profiles p on p.id=s.user_id
   where s.user_id=owner and p.is_active and s.status in ('active','trialing')
     and s.expires_at>now() and s.checked_at>now()-interval '2 hours'
 ) v order by child_limit desc,current_period_end desc nulls last limit 1;
$$;
revoke all on function public.family_subscription_for(uuid) from public,anon,authenticated;
commit;