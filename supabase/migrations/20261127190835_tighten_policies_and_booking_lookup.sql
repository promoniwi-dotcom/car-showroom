revoke all on function public.handle_new_user() from public,anon,authenticated;
create index if not exists chat_leads_inquiry_idx on public.chat_leads(inquiry_id);
create index if not exists chat_leads_car_idx on public.chat_leads(interested_car_id);
create index if not exists inquiries_car_idx on public.inquiries(car_id);
create index if not exists test_drives_car_idx on public.test_drives(car_id);

create schema if not exists private;
revoke all on schema private from public,anon,authenticated;
grant usage on schema private to anon,authenticated;
create or replace function private.lookup_token_payment(p_booking_ref text,p_phone text)
returns table(booking_ref text,status text,amount_pkr bigint,method text,car_title text,car_id uuid,car_slug text,created_at timestamptz,failure_reason text)
language sql security definer set search_path = '' as $$
 select tp.booking_ref,tp.status,tp.amount_pkr,tp.method,c.title,c.id,c.slug,tp.created_at,tp.failure_reason
 from public.token_payments tp join public.cars c on c.id=tp.car_id
 where tp.booking_ref=p_booking_ref and tp.phone=p_phone limit 1;
$$;
revoke all on function private.lookup_token_payment(text,text) from public;
grant execute on function private.lookup_token_payment(text,text) to anon,authenticated;
create or replace function public.get_token_payment_status(p_booking_ref text,p_phone text)
returns table(booking_ref text,status text,amount_pkr bigint,method text,car_title text,car_id uuid,car_slug text,created_at timestamptz,failure_reason text)
language sql security invoker set search_path = '' as $$
 select * from private.lookup_token_payment(p_booking_ref,p_phone);
$$;
grant execute on function public.get_token_payment_status(text,text) to anon,authenticated;
