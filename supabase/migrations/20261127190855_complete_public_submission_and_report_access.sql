grant insert on public.chat_leads to anon,authenticated;
update storage.buckets set public=true where id='inspection-reports';
create policy public_read_inspection_reports on storage.objects for select to anon,authenticated using(bucket_id='inspection-reports');
