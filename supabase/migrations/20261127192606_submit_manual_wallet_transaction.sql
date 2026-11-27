create or replace function private.submit_token_transaction(
 p_booking_ref text,p_phone text,p_transaction_id text
) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_rows integer;
begin
 if length(trim(coalesce(p_booking_ref,'')))<6 or length(trim(coalesce(p_booking_ref,'')))>40 then raise exception 'Invalid booking reference'; end if;
 if length(trim(coalesce(p_phone,'')))<8 or length(trim(coalesce(p_phone,'')))>24 then raise exception 'Invalid phone number'; end if;
 if length(trim(coalesce(p_transaction_id,'')))<4 or length(trim(coalesce(p_transaction_id,'')))>100 then raise exception 'Enter a valid wallet transaction reference'; end if;
 update public.token_payments set transaction_id=trim(p_transaction_id),updated_at=now()
 where booking_ref=trim(p_booking_ref) and phone=trim(p_phone) and status='pending'
 and (transaction_id is null or transaction_id='');
 get diagnostics v_rows = row_count;
 if v_rows=0 then raise exception 'Booking not found or transaction reference already submitted'; end if;
 return true;
end $$;
revoke all on function private.submit_token_transaction(text,text,text) from public;
grant execute on function private.submit_token_transaction(text,text,text) to anon,authenticated;

create or replace function public.submit_token_transaction(p_booking_ref text,p_phone text,p_transaction_id text)
returns boolean language sql security invoker set search_path = '' as $$
 select private.submit_token_transaction(p_booking_ref,p_phone,p_transaction_id);
$$;
grant execute on function public.submit_token_transaction(text,text,text) to anon,authenticated;

drop function if exists private.lookup_token_payment(text,text);
drop function if exists public.get_token_payment_status(text,text);
create function private.lookup_token_payment(p_booking_ref text,p_phone text)
returns table(booking_ref text,status text,amount_pkr bigint,method text,car_title text,car_id uuid,car_slug text,created_at timestamptz,failure_reason text,transaction_id text)
language sql security definer set search_path = '' as $$
 select tp.booking_ref,tp.status,tp.amount_pkr,tp.method,c.title,c.id,c.slug,tp.created_at,tp.failure_reason,tp.transaction_id
 from public.token_payments tp join public.cars c on c.id=tp.car_id
 where tp.booking_ref=p_booking_ref and tp.phone=p_phone limit 1;
$$;
grant execute on function private.lookup_token_payment(text,text) to anon,authenticated;
create function public.get_token_payment_status(p_booking_ref text,p_phone text)
returns table(booking_ref text,status text,amount_pkr bigint,method text,car_title text,car_id uuid,car_slug text,created_at timestamptz,failure_reason text,transaction_id text)
language sql security invoker set search_path = '' as $$
 select * from private.lookup_token_payment(p_booking_ref,p_phone);
$$;
grant execute on function public.get_token_payment_status(text,text) to anon,authenticated;
