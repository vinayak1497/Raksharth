alter table public.rk_opportunities alter column price drop not null;
create unique index rk_one_enquiry_conversion on public.rk_events(owner, (detail->>'message')) where kind='Enquiry linked';
create function rk_private.require_priced_receipt() returns trigger language plpgsql set search_path='' as $$
begin
 if new.kind in ('Payment','Advance') and exists(select 1 from public.rk_opportunities o where o.owner=new.owner and o.id=new.opportunity and o.price is null) then raise exception 'Set an order value before recording a customer receipt';end if;return new;
end $$;
create trigger rk_priced_receipt before insert on public.rk_transactions for each row execute function rk_private.require_priced_receipt();
create function public.rk_convert_enquiry(message_id uuid,title text,quantity integer,token uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); msg public.rk_events; linked uuid; result uuid;
begin
 if who is null then raise exception 'Sign in to continue';end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 select * into msg from public.rk_events where id=message_id and owner=who and kind='message' and detail->>'mode'='Incoming enquiry';
 if msg.id is null then raise exception 'Choose an incoming enquiry';end if;
 select opportunity into linked from public.rk_events where owner=who and kind='Enquiry linked' and detail->>'message'=message_id::text;
 if linked is not null then return linked;end if;
 result:=public.rk_save('opportunity',jsonb_build_object('name',title,'qty',quantity,'source','Communication simulator','notes',msg.detail->>'text'),token);
 insert into public.rk_events(owner,opportunity,kind,detail) values(who,result,'Enquiry linked',jsonb_build_object('message',message_id));
 return result;
end $$;
revoke all on function public.rk_convert_enquiry(uuid,text,integer,uuid) from public,anon;
grant execute on function public.rk_convert_enquiry(uuid,text,integer,uuid) to authenticated;


create function rk_private.retain_priced_receipts() returns trigger language plpgsql set search_path='' as $$
begin
 if new.price is null and exists(select 1 from rk_private.ledger(new.owner) l where l.opp=new.id and l.received>0) then raise exception 'Refund outstanding receipts before removing the order value';end if;
 return new;
end $$;
create trigger rk_keep_order_value before update of price on public.rk_opportunities for each row execute function rk_private.retain_priced_receipts();
create or replace function public.rk_combined(opportunities uuid[]) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=auth.uid(); count_selected int; revenue bigint; cost bigint; upfront bigint; liquid bigint; capacity boolean; any_loss boolean;
begin
 if who is null or coalesce(cardinality(opportunities),0) not between 1 and 50 then raise exception 'Choose between 1 and 50 open opportunities'; end if;
 with selected as (select o.*,rk_private.evaluate(o) as a from public.rk_opportunities o where owner=who and id=any(opportunities) and stage in ('Enquiry','Qualified','Proposal'))
 select count(*),case when count(a->>'revenue')=count(*) then sum((a->>'revenue')::bigint) end,case when count(cost_input)=count(*) then sum(cost_input) end,case when count(upfront_input)=count(*) then sum(upfront_input) end,bool_or((a->>'classification')='Financially infeasible')
 into count_selected,revenue,cost,upfront,any_loss from (select a,(a->>'cost')::bigint cost_input,(a->>'upfront')::bigint upfront_input from selected) s;
 if count_selected<>cardinality(opportunities) then raise exception 'Selection contains a duplicate or unavailable opportunity';end if;
 select coalesce(bool_and(rk_private.capacity(who,grouped.product,null,grouped.quantity)),true) into capacity from
 (select o.product,sum(o.qty)::int quantity from public.rk_opportunities o where owner=who and id=any(opportunities) and product is not null group by o.product) grouped;
 liquid:=(rk_private.balance(who)->>'liquid')::bigint;
 return rk_private.assess(revenue,cost,upfront,liquid,capacity)||jsonb_build_object('includes_loss',coalesce(any_loss,false),'count',count_selected);
end $$;
