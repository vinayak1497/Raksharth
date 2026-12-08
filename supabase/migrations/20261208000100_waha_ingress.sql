create table public.rk_whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.rk_business(id),
  external_id text not null check (length(external_id) between 1 and 300),
  chat_id text not null check (length(chat_id) between 1 and 180),
  body text not null check (length(body) between 1 and 2000),
  received_at timestamptz not null default now(),
  unique(owner, external_id)
);
alter table public.rk_whatsapp_messages enable row level security;
grant select on public.rk_whatsapp_messages to authenticated;
create policy rk_whatsapp_owner_read on public.rk_whatsapp_messages
  for select to authenticated using (owner = (select auth.uid()));

create function public.rk_ingest_whatsapp(p_owner uuid, p_external_id text, p_chat_id text, p_body text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare inserted uuid;
begin
  if not exists(select 1 from public.rk_business where id = p_owner and ready) then
    raise exception 'Business unavailable';
  end if;
  insert into public.rk_whatsapp_messages(owner, external_id, chat_id, body)
  values(p_owner, p_external_id, p_chat_id, p_body)
  on conflict(owner, external_id) do nothing returning id into inserted;
  if inserted is null then return false; end if;
  insert into public.rk_events(owner, kind, detail)
  values(p_owner, 'message', jsonb_build_object('text', p_body, 'mode', 'Incoming enquiry', 'source', 'WAHA', 'chat', p_chat_id));
  return true;
end $$;
revoke all on function public.rk_ingest_whatsapp(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.rk_ingest_whatsapp(uuid,text,text,text) to service_role;
