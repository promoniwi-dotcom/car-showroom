create unique index if not exists token_payments_method_transaction_id_unique
on public.token_payments(method,transaction_id)
where transaction_id is not null and transaction_id <> '';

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
exception when unique_violation then
 raise exception 'This wallet transaction reference has already been used';
end $$;
