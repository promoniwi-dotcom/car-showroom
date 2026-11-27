drop policy if exists public_upload_tradein_photos on storage.objects;
create policy public_upload_tradein_photos on storage.objects for insert to anon,authenticated
with check(bucket_id='trade-in-photos' and name like 'submissions/%');
