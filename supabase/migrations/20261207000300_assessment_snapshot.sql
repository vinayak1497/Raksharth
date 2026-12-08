create or replace function rk_private.evaluate(o public.rk_opportunities) returns jsonb language sql stable set search_path='' as $$
 with inputs as (select rk_private.balance(o.owner,o.id) as funds, rk_private.capacity(o.owner,o.product,o.id,o.qty) as capacity,
 coalesce((select spent from rk_private.ledger(o.owner) where opp=o.id),0) as spent,
 coalesce((select received from rk_private.ledger(o.owner) where opp=o.id),0) as receipts),
 evaluated as (select *,rk_private.assess(o.price*o.qty-o.discount,o.cost,case when o.upfront is null then null else greatest(0,o.upfront-spent) end,(funds->>'liquid')::bigint,capacity) as result from inputs)
 select result||jsonb_build_object('version','1.1','quantity',o.qty,'unit_price',o.price,'discount',o.discount,'estimated_upfront',o.upfront,'already_spent',spent,
 'receipts',receipts,'cash',funds->'cash','reserve',funds->'reserved','committed',funds->'committed','capacity_ok',capacity,
 'required_advance',result->'gap','assumption','Remaining upfront costs precede further customer receipts. Received advances are included in cash.') from evaluated
$$;
create or replace function public.rk_simulate(price_rupees text,quantity integer,cost_rupees text,upfront_rupees text,advance_rupees text,opportunity_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=auth.uid(); v jsonb:=jsonb_build_object('price',price_rupees,'cost',cost_rupees,'upfront',upfront_rupees,'advance',advance_rupees);
rev bigint; c bigint:=rk_private.money(v,'cost'); u bigint:=rk_private.money(v,'upfront'); a bigint:=coalesce(rk_private.money(v,'advance'),0);
o public.rk_opportunities; spent_already bigint:=0; receipts bigint:=0;
begin
 if who is null or quantity is null or quantity not between 1 and 100000 then raise exception 'Invalid owner or quantity'; end if;
 if opportunity_id is not null then
 select * into strict o from public.rk_opportunities where owner=who and id=opportunity_id and stage in ('Enquiry','Qualified','Proposal');
 select coalesce(sum(l.spent),0),coalesce(sum(l.received),0) into spent_already,receipts from rk_private.ledger(who) l where l.opp=o.id;
 end if;
 rev:=rk_private.money(v,'price')*quantity-coalesce(o.discount,0);
 if rev<0 or rev>100000000000000 or u>c or a+receipts>rev then raise exception 'Check discount, costs and available advance'; end if;
 return rk_private.assess(rev,c,case when u is null then null else greatest(0,u-spent_already) end,(rk_private.balance(who)->>'liquid')::bigint+a,rk_private.capacity(who,o.product,o.id,quantity))||jsonb_build_object('version','1.1');
end $$;

