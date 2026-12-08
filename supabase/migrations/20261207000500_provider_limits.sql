create table rk_private.provider_usage (
 owner uuid not null references auth.users(id),service text not null, hour timestamptz not null, requests integer not null,
 primary key(owner,service,hour)
);
alter table rk_private.provider_usage enable row level security;
create function public.rk_allow_provider(service text) returns boolean language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); n int;
begin
 if who is null or service not in ('places','companion') or not exists(select 1 from public.rk_business b where b.id=who and b.ready) then return false; end if;
 insert into rk_private.provider_usage as usage values(who,service,date_trunc('hour',now()),1)
 on conflict on constraint provider_usage_pkey do update set requests=usage.requests+1 where usage.requests < 20 returning requests into n;
 return n is not null;
end $$;
revoke all on function public.rk_allow_provider(text) from public,anon;
grant execute on function public.rk_allow_provider(text) to authenticated;

