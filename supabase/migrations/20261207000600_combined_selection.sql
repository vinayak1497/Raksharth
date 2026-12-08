create function public.rk_combined(opportunities uuid[]) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=auth.uid(); count_selected int; revenue bigint; cost bigint; upfront bigint; liquid bigint; capacity boolean; any_loss boolean;
begin
 if who is null or coalesce(cardinality(opportunities),0) not between 1 and 50 then raise exception 'Choose between 1 and 50 open opportunities'; end if;
 with selected as (select o.*,rk_private.evaluate(o) as a from public.rk_opportunities o where owner=who and id=any(opportunities) and stage in ('Enquiry','Qualified','Proposal'))
 select count(*),sum((a->>'revenue')::bigint),case when count(cost_input)=count(*) then sum(cost_input) end,case when count(upfront_input)=count(*) then sum(upfront_input) end,bool_or((a->>'classification')='Financially infeasible')
 into count_selected,revenue,cost,upfront,any_loss from (select a,(a->>'cost')::bigint cost_input,(a->>'upfront')::bigint upfront_input from selected) s;
 if count_selected<>cardinality(opportunities) then raise exception 'Selection contains a duplicate or unavailable opportunity';end if;
 select coalesce(bool_and(rk_private.capacity(who,grouped.product,null,grouped.quantity)),true) into capacity from
 (select o.product,sum(o.qty)::int quantity from public.rk_opportunities o where owner=who and id=any(opportunities) and product is not null group by o.product) grouped;
 liquid:=(rk_private.balance(who)->>'liquid')::bigint;
 return rk_private.assess(revenue,cost,upfront,liquid,capacity)||jsonb_build_object('includes_loss',coalesce(any_loss,false),'count',count_selected);
end $$;
revoke all on function public.rk_combined(uuid[]) from public,anon;
grant execute on function public.rk_combined(uuid[]) to authenticated;

