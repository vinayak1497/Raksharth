insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('rk-receipts','rk-receipts',false,768000,array['image/png','image/jpeg']);
create policy rk_receipt_read on storage.objects for select to authenticated using(
 bucket_id='rk-receipts' and split_part(name,'/',1)=(select auth.uid())::text and
 exists(select 1 from public.rk_transactions t where t.owner=(select auth.uid()) and t.id::text=split_part(name,'/',2))
);
create policy rk_receipt_insert on storage.objects for insert to authenticated with check(
 bucket_id='rk-receipts' and split_part(name,'/',1)=(select auth.uid())::text and
 split_part(name,'/',3) in ('receipt.png','receipt.jpg') and array_length(string_to_array(name,'/'),1)=3 and
 exists(select 1 from public.rk_transactions t where t.owner=(select auth.uid()) and t.id::text=split_part(name,'/',2))
);


create function public.rk_receipt_ids() returns setof text language sql stable security definer set search_path='' as $$
 select distinct split_part(o.name,'/',2) from storage.objects o where bucket_id='rk-receipts' and split_part(o.name,'/',1)=auth.uid()::text
$$;
revoke all on function public.rk_receipt_ids() from public,anon;
grant execute on function public.rk_receipt_ids() to authenticated;
