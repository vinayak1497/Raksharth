alter table public.rk_opportunities add column acquisition bigint check(acquisition>=0),
 add column probability_bps int check(probability_bps between 0 and 10000),
 add column payment_terms text, add column promised_advance_bps int check(promised_advance_bps between 0 and 10000),
 add column delivery_date date;
alter table public.rk_transactions add column occurred_on date not null default ((now() at time zone 'Asia/Kolkata')::date);
create function public.rk_save(action text,payload jsonb,token uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); ident uuid; o public.rk_opportunities; b public.rk_business; added uuid; before_ready boolean;
begin
 if who is null then raise exception 'Sign in to continue'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 if exists(select 1 from public.rk_requests r where r.owner=who and r.token=rk_save.token) then return public.rk_command(action,payload,token); end if;
 select ready into before_ready from public.rk_business where id=who;
 ident:=public.rk_command(action,payload,token);
 if action in ('opportunity','revise') then
 update public.rk_opportunities set acquisition=rk_private.money(payload,'acquisition'),probability_bps=rk_private.money(payload,'probability')::int,
 promised_advance_bps=rk_private.money(payload,'promised_advance')::int,payment_terms=left(payload->>'payment_terms',500),delivery_date=nullif(payload->>'delivery_date','')::date where owner=who and id=ident returning * into o;
 if o.acquisition is not null or o.probability_bps is not null or o.promised_advance_bps is not null or o.payment_terms is not null or o.delivery_date is not null then
 insert into public.rk_events(owner,opportunity,kind,detail) values(who,ident,'Commercial terms',jsonb_strip_nulls(jsonb_build_object('acquisition',o.acquisition,'probability_bps',o.probability_bps,'promised_advance_bps',o.promised_advance_bps,'payment_terms',o.payment_terms,'delivery_date',o.delivery_date)));
 end if;
 elsif action='transaction' and nullif(payload->>'occurred_on','') is not null then
 if (payload->>'occurred_on')::date>(now() at time zone 'Asia/Kolkata')::date then raise exception 'A recorded transaction cannot be dated in the future'; end if;
 update public.rk_transactions set occurred_on=(payload->>'occurred_on')::date where owner=who and id=ident;
 elsif action='onboard' and not coalesce(before_ready,false) then
 select * into b from public.rk_business where id=who;
 if nullif(trim(b.profile->>'product_name'),'') is not null then
 insert into public.rk_products(owner,name,price,cost,stock) values(who,rk_private.label(b.profile,'product_name'),rk_private.money(b.profile,'product_price'),rk_private.money(b.profile,'product_cost'),nullif(b.profile->>'product_stock','')::int) returning id into added;
 insert into public.rk_events(owner,kind,detail) values(who,'product',jsonb_build_object('product',added,'source','Onboarding'));
 end if;
 end if;return ident;
end $$;
create function public.rk_import(action text,records jsonb,token uuid) returns integer language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); item jsonb; req public.rk_requests; n int;
begin
 if who is null or token is null or action not in ('opportunity','transaction') or jsonb_typeof(records)<>'array' or octet_length(records::text)>100000 then raise exception 'Invalid import'; end if;
 n:=jsonb_array_length(records);if n not between 1 and 50 then raise exception 'Import between 1 and 50 rows'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 select * into req from public.rk_requests r where r.owner=who and r.token=rk_import.token;
 if found then if req.action<>'import_'||action or req.payload<>records then raise exception 'Request identifier already used';end if;return n;end if;
 for item in select value from jsonb_array_elements(records) loop perform public.rk_save(action,item,gen_random_uuid());end loop;
 insert into public.rk_requests values(who,token,'import_'||action,records,null);
 return n;
end $$;
revoke all on function public.rk_save(text,jsonb,uuid),public.rk_import(text,jsonb,uuid) from public,anon;
grant execute on function public.rk_save(text,jsonb,uuid),public.rk_import(text,jsonb,uuid) to authenticated;

