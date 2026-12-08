alter table public.rk_opportunities add check (qty*price<=100000000000000);
create function public.rk_simulate(price_rupees text,quantity integer,cost_rupees text,upfront_rupees text,advance_rupees text,opportunity_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=auth.uid(); b jsonb; v jsonb:=jsonb_build_object('price',price_rupees,'cost',cost_rupees,'upfront',upfront_rupees,'advance',advance_rupees);
 rev bigint; c bigint:=rk_private.money(v,'cost'); u bigint:=rk_private.money(v,'upfront'); a bigint:=rk_private.money(v,'advance'); o public.rk_opportunities;
begin
 if who is null or quantity not between 1 and 100000 or quantity is null then raise exception 'Invalid owner or quantity'; end if;
 if opportunity_id is not null then select * into strict o from public.rk_opportunities where owner=who and id=opportunity_id and stage in ('Enquiry','Qualified','Proposal'); end if;
 rev:=rk_private.money(v,'price')*quantity-coalesce(o.discount,0);
 if rev<0 or u>c or coalesce(a,0)+coalesce((select received from rk_private.ledger(who) where opp=o.id),0)>rev then raise exception 'Check discount, costs and available advance'; end if;
 b:=rk_private.balance(who);
 return rk_private.assess(rev,c,u,(b->>'liquid')::bigint+coalesce(a,0),rk_private.capacity(who,o.product,o.id,quantity));
end $$;

create function public.rk_command(action text,payload jsonb,token uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); b public.rk_business; req public.rk_requests; oid uuid; ident uuid;
 o public.rk_opportunities; ord public.rk_orders; inv public.rk_invoices; snap jsonb; detail jsonb:='{}';
 amount bigint; received bigint; customer_id uuid; product_id uuid; opportunity_name text; row_data record;
begin
 if who is null or token is null then raise exception 'Sign in to continue'; end if;
 if jsonb_typeof(payload)<>'object' or octet_length(payload::text)>24000 then raise exception 'Invalid request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 select * into req from public.rk_requests where owner=who and rk_requests.token=rk_command.token;
 if found then
 if req.action<>action or req.payload<>payload then raise exception 'Request identifier already used'; end if;
 return req.result; end if;
 if (select count(*) from public.rk_events where owner=who and created_at>now()-interval '1 minute')>120 then raise exception 'Please wait before making more changes'; end if;
 select * into b from public.rk_business where id=who;
 if action in ('profile','onboard') then
 if b.ready and action='onboard' then raise exception 'Onboarding already completed'; end if;
 if b.ready and (payload ? 'opening') and rk_private.money(payload,'opening') is distinct from b.opening and exists(select 1 from public.rk_transactions where owner=who) then raise exception 'Opening balance is locked after the first transaction'; end if;
 insert into public.rk_business(id,name,profile,opening,reserve,commitments,ready)
 values(who,rk_private.label(payload,'name'),coalesce(payload->'profile','{}'),rk_private.money(payload,'opening'),rk_private.money(payload,'reserve'),rk_private.money(payload,'commitments'),action='onboard')
 on conflict(id) do update set name=excluded.name,profile=rk_business.profile||excluded.profile,opening=case when payload ? 'opening' then excluded.opening else rk_business.opening end,
 reserve=case when payload ? 'reserve' then excluded.reserve else rk_business.reserve end,commitments=case when payload ? 'commitments' then excluded.commitments else rk_business.commitments end,
 ready=rk_business.ready or excluded.ready;
 ident:=who;
 elsif action='demo' then
 if b.ready or exists(select 1 from public.rk_opportunities where owner=who) then raise exception 'Start the example in a new workspace'; end if;
 insert into public.rk_business(id,name,opening,reserve,commitments,ready,demo,profile) values(who,'Ananya''s Home Bakery',700000,0,0,true,true,'{"category":"Bakery and food","city":"Mumbai"}')
 on conflict(id) do update set name=excluded.name,opening=excluded.opening,reserve=0,commitments=0,ready=true,demo=true,profile=excluded.profile;
 for row_data in select * from (values ('A','Celebration cakes','Event studio',2000000,1200000),('B','Corporate gift boxes','Office pantry',1500000,600000),('C','Weekend cupcakes','Neighbourhood café',1000000,400000)) as s(code,item,buyer,price,cost) loop
 insert into public.rk_customers(owner,name) values(who,row_data.buyer) returning id into customer_id;
 insert into public.rk_products(owner,name,price,cost) values(who,row_data.item,row_data.price,row_data.cost) returning id into product_id;
 insert into public.rk_opportunities(owner,name,customer,product,qty,price,cost,upfront,source) values(who,'Order '||row_data.code||' · '||row_data.item,customer_id,product_id,1,row_data.price,row_data.cost,row_data.cost,'Fictional example') returning * into o;
 insert into public.rk_events(owner,opportunity,kind,detail) values(who,o.id,'Assessment',rk_private.evaluate(o));
 end loop; ident:=who;
 else
 if not coalesce(b.ready,false) then raise exception 'Complete onboarding first'; end if;
 oid:=nullif(payload->>'opportunity','')::uuid;
 if oid is not null then select * into o from public.rk_opportunities where owner=who and id=oid; if not found then raise exception 'Opportunity unavailable'; end if;
 select * into ord from public.rk_orders where owner=who and opportunity=oid;
 select * into inv from public.rk_invoices where owner=who and order_id=ord.id;
 end if;
 if action in ('evaluate','approve','convert','invoice','fulfil','stage','revise','proposal','followup') and oid is null then raise exception 'Choose an opportunity'; end if;
 case action
 when 'customer' then
 insert into public.rk_customers(owner,name,contact) values(who,rk_private.label(payload,'name'),left(payload->>'contact',250)) returning id into ident;
 when 'product' then
 insert into public.rk_products(owner,name,price,cost,stock) values(who,rk_private.label(payload,'name'),rk_private.money(payload,'price'),rk_private.money(payload,'cost'),nullif(payload->>'stock','')::int) returning id into ident;
 when 'stock' then
 update public.rk_products set stock=stock+(payload->>'change')::int where owner=who and id=(payload->>'product')::uuid and stock is not null and nullif(payload->>'change','') is not null and stock+(payload->>'change')::int >= coalesce((select sum(qty) from public.rk_opportunities where owner=who and product=rk_products.id and stage='Approved'),0) returning id into ident;
 if ident is null then raise exception 'Check available stock and quantity'; end if;
 detail:=jsonb_build_object('product',ident,'change',payload->>'change');
 when 'opportunity','revise' then
 if action='revise' and o.stage not in ('Enquiry','Qualified','Proposal') then raise exception 'Only open estimates can change'; end if;
 customer_id:=nullif(payload->>'customer','')::uuid; product_id:=nullif(payload->>'product','')::uuid;
 if action='opportunity' then
 insert into public.rk_opportunities(owner,name,customer,product,qty,price,discount,cost,upfront,notes,due,source)
 values(who,rk_private.label(payload,'name'),customer_id,product_id,(payload->>'qty')::int,rk_private.money(payload,'price'),coalesce(rk_private.money(payload,'discount'),0),rk_private.money(payload,'cost'),rk_private.money(payload,'upfront'),left(payload->>'notes',2000),nullif(payload->>'due','')::date,coalesce(nullif(left(payload->>'source',80),''),'Manual')) returning * into o;
 else
 update public.rk_opportunities set name=rk_private.label(payload,'name'),customer=customer_id,product=product_id,qty=(payload->>'qty')::int,price=rk_private.money(payload,'price'),discount=coalesce(rk_private.money(payload,'discount'),0),cost=rk_private.money(payload,'cost'),upfront=rk_private.money(payload,'upfront'),notes=left(payload->>'notes',2000),due=nullif(payload->>'due','')::date where id=oid and owner=who returning * into o;
 if (select received from rk_private.ledger(who) where opp=oid)>o.price*o.qty-o.discount then raise exception 'Refund excess receipts before revising the order value'; end if;
 end if; oid:=o.id; ident:=oid; detail:=rk_private.evaluate(o);
 when 'evaluate' then detail:=rk_private.evaluate(o); ident:=oid;
 when 'approve' then
 detail:=rk_private.evaluate(o);
 if o.stage not in ('Enquiry','Qualified','Proposal') or detail->>'classification'<>'Feasible' then raise exception 'Resolve financial or capacity constraints before approval'; end if;
 update public.rk_opportunities set stage='Approved' where id=oid; ident:=oid;
 when 'convert' then
 if o.stage<>'Approved' then raise exception 'Owner approval required'; end if;
 snap:=rk_private.evaluate(o);
 if snap->>'classification'<>'Feasible' then raise exception 'Reassess available cash and stock before converting'; end if;
 insert into public.rk_orders(owner,opportunity) values(who,oid) returning id into ident;
 update public.rk_opportunities set stage='Ordered' where id=oid;
 update public.rk_products set stock=stock-o.qty where id=o.product and stock is not null; detail:=snap;
 when 'invoice' then
 if ord.id is null then raise exception 'Convert to an order first'; end if;
 insert into public.rk_invoices(owner,order_id,number,amount,due) values(who,ord.id,(select coalesce(max(number),0)+1 from public.rk_invoices where owner=who),o.qty*o.price-o.discount,coalesce(nullif(payload->>'due','')::date,o.due,(now() at time zone 'Asia/Kolkata')::date+7)) returning id into ident;
 when 'fulfil' then
 update public.rk_orders set status='Fulfilled' where id=ord.id and status='In production' returning id into ident;
 if ident is null then raise exception 'Choose an open order'; end if;
 when 'transaction' then
 amount:=rk_private.money(payload,'amount');
 if coalesce(amount,0)<=0 then raise exception 'Enter a positive amount'; end if;
 select coalesce(sum(l.received),0) into received from rk_private.ledger(who) l where l.opp=oid;
 if payload->>'kind' in ('Advance','Payment','Refund') and oid is null then raise exception 'Link the receipt to an opportunity or order'; end if;
 if payload->>'kind'='Payment' and inv.id is null then raise exception 'Create an invoice first or record an advance'; end if;
 if payload->>'kind'='Advance' and o.stage='Archived' then raise exception 'Opportunity is archived'; end if;
 if payload->>'kind'='Income' and oid is not null then raise exception 'Use a linked payment or advance for customer receipts'; end if;
 if payload->>'kind' in ('Advance','Payment') and amount+received>o.qty*o.price-o.discount then raise exception 'Receipt exceeds outstanding value'; end if;
 if payload->>'kind'='Refund' and amount>received then raise exception 'Refund exceeds receipts'; end if;
 insert into public.rk_transactions(owner,opportunity,kind,amount,category,method) values(who,oid,payload->>'kind',amount,coalesce(nullif(left(payload->>'category',100),''),'Other'),coalesce(nullif(left(payload->>'method',50),''),'Manual')) returning id into ident;
 detail:=jsonb_build_object('amount',amount,'kind',payload->>'kind','transaction',ident);
 when 'stage' then
 if o.stage='Ordered' or payload->>'stage' not in ('Enquiry','Qualified','Proposal','Archived') then raise exception 'Invalid stage change'; end if;
 if payload->>'stage'='Archived' and exists(select 1 from rk_private.ledger(who) where opp=oid and received>0) then raise exception 'Refund outstanding advances first'; end if;
 update public.rk_opportunities set stage=payload->>'stage' where id=oid; ident:=oid; detail:=jsonb_build_object('stage',payload->>'stage');
 when 'proposal','followup','message','automation','preference','assistant' then
 detail:=jsonb_strip_nulls(jsonb_build_object('text',left(payload->>'text',2000),'date',nullif(payload->>'date','')::date,'mode',left(payload->>'mode',50))); ident:=gen_random_uuid();
 else raise exception 'Unknown action';
 end case;
 end if;
 insert into public.rk_events(owner,opportunity,kind,detail) values(who,oid,action,detail);
 insert into public.rk_requests values(who,token,action,payload,ident); return ident;
end $$;
revoke all on function public.rk_workspace(),public.rk_command(text,jsonb,uuid),public.rk_simulate(text,integer,text,text,text,uuid) from public,anon;
grant execute on function public.rk_workspace(),public.rk_command(text,jsonb,uuid),public.rk_simulate(text,integer,text,text,text,uuid) to authenticated;

