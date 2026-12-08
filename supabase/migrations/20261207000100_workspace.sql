create schema rk_private;
revoke all on schema rk_private from public, anon, authenticated;

create table public.rk_business (
 id uuid primary key references auth.users(id), name text not null check(length(name) between 1 and 160),
 profile jsonb not null default '{}', opening bigint check(opening >= 0), reserve bigint check(reserve >= 0),
 commitments bigint check(commitments >= 0), ready boolean not null default false, demo boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.rk_customers (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.rk_business(id),
 name text not null, contact text, unique(owner,id), created_at timestamptz not null default now()
);
create table public.rk_products (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.rk_business(id),
 name text not null, price bigint not null check(price >= 0), cost bigint check(cost >= 0),
 stock integer check(stock>=0), unique(owner,id), created_at timestamptz not null default now()
);
create table public.rk_opportunities (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.rk_business(id),
 name text not null, customer uuid, product uuid, qty integer not null check(qty between 1 and 100000),
 price bigint not null check(price>=0), discount bigint not null default 0 check(discount between 0 and qty*price),
 cost bigint check(cost>=0), upfront bigint check(upfront>=0 and upfront<=cost),
 stage text not null default 'Enquiry' check(stage in ('Enquiry','Qualified','Proposal','Approved','Ordered','Archived')),
 notes text, source text not null default 'Manual', due date, created_at timestamptz not null default now(),
 unique(owner,id), foreign key(owner,customer) references public.rk_customers(owner,id),
 foreign key(owner,product) references public.rk_products(owner,id)
);
create table public.rk_orders (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.rk_business(id),
 opportunity uuid not null unique, status text not null default 'In production' check(status in ('In production','Fulfilled')),
 created_at timestamptz not null default now(), unique(owner,id),
 foreign key(owner,opportunity) references public.rk_opportunities(owner,id)
);
create table public.rk_invoices (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.rk_business(id),
 order_id uuid not null unique, number int not null, amount bigint not null check(amount>=0), due date not null,
 unique(owner,number), foreign key(owner,order_id) references public.rk_orders(owner,id), created_at timestamptz not null default now()
);
create table public.rk_transactions (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.rk_business(id), opportunity uuid,
 kind text not null check(kind in ('Payment','Advance','Refund','Expense','Income')),
 amount bigint not null check(amount>0), category text not null, method text not null, created_at timestamptz not null default now(),
 foreign key(owner,opportunity) references public.rk_opportunities(owner,id)
);
create table public.rk_events (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.rk_business(id), opportunity uuid,
 kind text not null, detail jsonb not null, created_at timestamptz not null default now(),
 foreign key(owner,opportunity) references public.rk_opportunities(owner,id)
);
create table public.rk_requests (
 owner uuid not null references auth.users(id), token uuid not null, action text not null, payload jsonb not null, result uuid,
 primary key(owner,token)
);
do $$ declare t text; begin
 foreach t in array array['business','customers','products','opportunities','orders','invoices','transactions','events','requests'] loop
 execute format('alter table public.%I enable row level security','rk_'||t);
 execute format('revoke all on public.%I from public, anon, authenticated','rk_'||t);
 if t <> 'requests' then
 execute format('grant select on public.%I to authenticated','rk_'||t);
 execute format('create policy owner_read on public.%I for select to authenticated using (%I = (select auth.uid()))','rk_'||t,case when t='business' then 'id' else 'owner' end);
 end if;
 end loop;
end $$;
create index on public.rk_transactions(owner,opportunity);
create index on public.rk_events(owner,created_at desc);
create index on public.rk_orders(owner);
create index on public.rk_invoices(owner);

-- Integer paise. Unknown costs/cash stay null. Received advances are already in cash.
create function rk_private.assess(revenue bigint,cost bigint,upfront bigint,liquid bigint,capacity_ok boolean)
returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object('version','1.0','revenue',revenue,'cost',cost,'upfront',upfront,
 'liquid',liquid,'contribution',revenue-cost,'margin',round(100.0*(revenue-cost)/nullif(revenue,0),2),
 'gap',case when upfront is not null and liquid is not null then greatest(0,upfront-liquid) end,
 'classification',case when revenue is null or cost is null or upfront is null or liquid is null then 'Insufficient information'
 when revenue-cost<=0 then 'Financially infeasible' when not capacity_ok then 'Operationally constrained'
 when upfront>liquid then 'Feasible with conditions' else 'Feasible' end)
$$;
create function rk_private.ledger(who uuid) returns table(opp uuid, received bigint, spent bigint)
language sql stable set search_path='' as $$
 select opportunity, sum(case kind when 'Payment' then amount when 'Advance' then amount when 'Refund' then -amount else 0 end)::bigint,
 sum(case when kind='Expense' then amount else 0 end)::bigint from public.rk_transactions where owner=who group by opportunity
$$;
create function rk_private.balance(who uuid,skip_id uuid default null) returns jsonb
language sql stable set search_path='' as $$
 with flow as (select coalesce(sum(case when kind in ('Expense','Refund') then -amount else amount end),0)::bigint delta from public.rk_transactions where owner=who),
 held as (select coalesce(sum(greatest(0,o.upfront-coalesce(l.spent,0))),0)::bigint h from public.rk_opportunities o
 left join public.rk_orders r on r.opportunity=o.id left join rk_private.ledger(who) l on l.opp=o.id
 where o.owner=who and o.id is distinct from skip_id and o.stage in ('Approved','Ordered') and r.status is distinct from 'Fulfilled')
 select jsonb_build_object('cash',b.opening+delta,'reserved',b.reserve,'committed',b.commitments+h,'liquid',b.opening+delta-b.reserve-b.commitments-h)
 from public.rk_business b,flow,held where b.id=who
$$;
create function rk_private.capacity(who uuid,pid uuid,skip_id uuid,quantity int) returns boolean language sql stable set search_path='' as $$
 select coalesce((select p.stock >= quantity + coalesce((select sum(o.qty) from public.rk_opportunities o where o.owner=who and o.product=pid and o.stage='Approved' and o.id is distinct from skip_id),0)
 from public.rk_products p where p.id=pid and p.owner=who),true)
$$;
create function rk_private.evaluate(o public.rk_opportunities) returns jsonb language sql stable set search_path='' as $$
 select rk_private.assess(o.price*o.qty-o.discount,o.cost,o.upfront,(rk_private.balance(o.owner,o.id)->>'liquid')::bigint,rk_private.capacity(o.owner,o.product,o.id,o.qty))
$$;
create function public.rk_workspace() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('business',(select to_jsonb(b) from public.rk_business b where b.id=auth.uid()),'balance',rk_private.balance(auth.uid()),
 'customers',coalesce((select jsonb_agg(c order by c.name) from public.rk_customers c where c.owner=auth.uid()),'[]'),
 'products',coalesce((select jsonb_agg(p order by p.name) from public.rk_products p where p.owner=auth.uid()),'[]'),
 'opportunities',coalesce((select jsonb_agg(to_jsonb(o)||jsonb_build_object('assessment',rk_private.evaluate(o),'received',coalesce(l.received,0),'spent',coalesce(l.spent,0)) order by o.created_at) from public.rk_opportunities o left join rk_private.ledger(auth.uid()) l on l.opp=o.id where o.owner=auth.uid()),'[]'),
 'orders',coalesce((select jsonb_agg(r order by r.created_at desc) from public.rk_orders r where r.owner=auth.uid()),'[]'),
 'invoices',coalesce((select jsonb_agg(i order by i.number desc) from public.rk_invoices i where i.owner=auth.uid()),'[]'),
 'transactions',coalesce((select jsonb_agg(t order by t.created_at desc) from public.rk_transactions t where t.owner=auth.uid()),'[]'),
 'events',coalesce((select jsonb_agg(e order by e.created_at desc) from public.rk_events e where e.owner=auth.uid()),'[]'))
$$;
create function rk_private.money(payload jsonb,k text) returns bigint language plpgsql immutable set search_path='' as $$
declare val bigint; begin
 if nullif(payload->>k,'') is null then return null; end if;
 if (payload->>k) !~ '^[0-9]{1,10}([.][0-9]{1,2})?$' then raise exception 'Enter a nonnegative rupee amount with up to two decimal places'; end if;
 val:=((payload->>k)::numeric*100)::bigint; return val;
end $$;
create function rk_private.label(payload jsonb,k text) returns text language plpgsql immutable set search_path='' as $$
declare val text:=trim(payload->>k); begin
 if val is null or length(val) not between 1 and 160 then raise exception 'Enter a name between 1 and 160 characters'; end if; return val;
end $$;

