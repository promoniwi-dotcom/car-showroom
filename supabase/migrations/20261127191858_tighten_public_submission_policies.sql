drop policy if exists public_submit_inquiries on public.inquiries;
create policy public_submit_inquiries on public.inquiries for insert to anon
with check(status='new' and internal_notes is null and length(trim(name)) between 2 and 120
and length(trim(phone)) between 8 and 24
and (car_id is null or exists(select 1 from public.cars c where c.id=car_id and c.is_published)));

drop policy if exists public_submit_test_drives on public.test_drives;
create policy public_submit_test_drives on public.test_drives for insert to anon
with check(status='pending' and admin_notes is null and license_consent=true
and length(trim(full_name)) between 2 and 120 and length(trim(phone)) between 8 and 24
and preferred_date>=current_date
and exists(select 1 from public.cars c where c.id=car_id and c.is_published and c.status<>'sold'));

drop policy if exists public_submit_token_payments on public.token_payments;
create policy public_submit_token_payments on public.token_payments for insert to anon
with check(status='pending' and verified_at is null and refunded_at is null and admin_notes is null
and terms_accepted=true and length(trim(full_name)) between 2 and 120
and length(trim(phone)) between 8 and 24 and length(trim(wallet_number)) between 8 and 24
and amount_pkr=(select ss.token_amount_pkr from public.site_settings ss where ss.id=1)
and exists(select 1 from public.cars c where c.id=car_id and c.is_published and c.status='available'));

drop policy if exists public_submit_trade_ins on public.trade_in_requests;
create policy public_submit_trade_ins on public.trade_in_requests for insert to anon
with check(status='new' and offer_amount_pkr is null and offer_message is null and internal_notes is null
and length(trim(full_name)) between 2 and 120 and length(trim(phone)) between 8 and 24
and year between 1950 and extract(year from now())::integer+1 and cardinality(photos)<=8);

drop policy if exists public_submit_chat_leads on public.chat_leads;
create policy public_submit_chat_leads on public.chat_leads for insert to anon
with check(length(trim(phone)) between 8 and 24
and (name is null or length(trim(name)) between 2 and 120)
and (budget_pkr_max is null or budget_pkr_max>=0)
and language in ('en','ur') and jsonb_typeof(conversation)='array'
and jsonb_array_length(conversation)<=40
and (interested_car_id is null or exists(select 1 from public.cars c where c.id=interested_car_id and c.is_published)));
