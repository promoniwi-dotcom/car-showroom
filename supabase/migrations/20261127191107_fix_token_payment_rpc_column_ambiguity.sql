create or replace function public.submit_token_payment(
 p_car_id uuid,p_full_name text,p_phone text,p_cnic text,p_email text,
 p_method text,p_wallet_number text,p_terms_accepted boolean
) returns table(booking_ref text,amount_pkr bigint,status text)
language plpgsql security invoker set search_path = '' as $$
declare v_ref text; v_amount bigint;
begin
 if p_terms_accepted is not true then raise exception 'Terms must be accepted'; end if;
 if p_method not in ('jazzcash','easypaisa') then raise exception 'Invalid payment method'; end if;
 if not exists(select 1 from public.cars c where c.id=p_car_id and c.is_published and c.status='available') then raise exception 'Vehicle unavailable'; end if;
 select ss.token_amount_pkr into v_amount from public.site_settings ss where ss.id=1;
 v_amount:=coalesce(v_amount,50000);
 v_ref:='EM-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12));
 insert into public.token_payments(booking_ref,car_id,full_name,phone,cnic,email,method,wallet_number,amount_pkr,terms_accepted)
 values(v_ref,p_car_id,trim(p_full_name),trim(p_phone),nullif(trim(p_cnic),''),nullif(trim(p_email),''),p_method,trim(p_wallet_number),v_amount,true);
 return query select v_ref,v_amount,'pending'::text;
end $$;
