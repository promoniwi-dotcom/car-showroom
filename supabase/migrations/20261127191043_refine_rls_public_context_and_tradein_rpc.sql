grant select(showroom_name,contact_phone,whatsapp_number,address,working_hours,token_amount_pkr,token_refund_hours,default_interest_rate)
on public.site_settings to anon,authenticated;
create policy public_read_safe_site_settings on public.site_settings for select to anon using(id=1);
grant select on public.chatbot_settings to anon,authenticated;
create policy public_read_chatbot_settings on public.chatbot_settings for select to anon using(id=1);

drop policy if exists admin_manage_cars on public.cars;
drop policy if exists public_read_published_cars on public.cars;
create policy anon_read_published_cars on public.cars for select to anon using(is_published);
create policy authenticated_read_cars on public.cars for select to authenticated
using(is_published or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_cars on public.cars for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_cars on public.cars for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_cars on public.cars for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
drop policy if exists increment_public_car_views on public.cars;
create policy increment_public_car_views on public.cars for update to anon using(is_published) with check(is_published);

drop policy if exists admin_manage_car_images on public.car_images;
drop policy if exists public_read_published_car_images on public.car_images;
create policy anon_read_published_car_images on public.car_images for select to anon
using(exists(select 1 from public.cars c where c.id=car_id and c.is_published));
create policy authenticated_read_car_images on public.car_images for select to authenticated
using(exists(select 1 from public.cars c where c.id=car_id and (c.is_published or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))));
create policy admin_insert_car_images on public.car_images for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_car_images on public.car_images for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_car_images on public.car_images for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists admin_manage_inquiries on public.inquiries;
create policy admin_read_inquiries on public.inquiries for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_inquiries on public.inquiries for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_inquiries on public.inquiries for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_inquiries on public.inquiries for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
drop policy if exists public_submit_inquiries on public.inquiries;
create policy public_submit_inquiries on public.inquiries for insert to anon with check(status='new' and internal_notes is null);

drop policy if exists admin_manage_test_drives on public.test_drives;
create policy admin_read_test_drives on public.test_drives for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_test_drives on public.test_drives for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_test_drives on public.test_drives for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_test_drives on public.test_drives for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
drop policy if exists public_submit_test_drives on public.test_drives;
create policy public_submit_test_drives on public.test_drives for insert to anon with check(status='pending' and admin_notes is null);

drop policy if exists admin_manage_token_payments on public.token_payments;
create policy admin_read_token_payments on public.token_payments for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_token_payments on public.token_payments for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_token_payments on public.token_payments for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_token_payments on public.token_payments for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
drop policy if exists public_submit_token_payments on public.token_payments;
create policy public_submit_token_payments on public.token_payments for insert to anon
with check(status='pending' and verified_at is null and refunded_at is null and admin_notes is null);

drop policy if exists admin_manage_trade_ins on public.trade_in_requests;
create policy admin_read_trade_ins on public.trade_in_requests for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_trade_ins on public.trade_in_requests for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_trade_ins on public.trade_in_requests for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_trade_ins on public.trade_in_requests for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
drop policy if exists public_submit_trade_ins on public.trade_in_requests;
create policy public_submit_trade_ins on public.trade_in_requests for insert to anon
with check(status='new' and offer_amount_pkr is null and offer_message is null and internal_notes is null);

drop policy if exists admin_manage_chat_leads on public.chat_leads;
create policy admin_read_chat_leads on public.chat_leads for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_chat_leads on public.chat_leads for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_chat_leads on public.chat_leads for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_chat_leads on public.chat_leads for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
drop policy if exists public_submit_chat_leads on public.chat_leads;
create policy public_submit_chat_leads on public.chat_leads for insert to anon with check(true);

drop policy if exists admin_manage_site_settings on public.site_settings;
create policy admin_read_site_settings on public.site_settings for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_site_settings on public.site_settings for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
drop policy if exists admin_manage_chatbot_settings on public.chatbot_settings;
create policy admin_read_chatbot_settings on public.chatbot_settings for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_chatbot_settings on public.chatbot_settings for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists public_read_active_banners on public.banners;
drop policy if exists admin_manage_banners on public.banners;
create policy anon_read_active_banners on public.banners for select to anon using(is_active);
create policy admin_read_banners on public.banners for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_banners on public.banners for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_banners on public.banners for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_banners on public.banners for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists public_read_active_team on public.team_members;
drop policy if exists admin_manage_team on public.team_members;
create policy anon_read_active_team on public.team_members for select to anon using(is_active);
create policy admin_read_team on public.team_members for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_team on public.team_members for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_team on public.team_members for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_team on public.team_members for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists public_read_published_testimonials on public.testimonials;
drop policy if exists admin_manage_testimonials on public.testimonials;
create policy anon_read_published_testimonials on public.testimonials for select to anon using(is_published);
create policy admin_read_testimonials on public.testimonials for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_testimonials on public.testimonials for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_testimonials on public.testimonials for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_testimonials on public.testimonials for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists public_read_enabled_faqs on public.faqs;
drop policy if exists admin_manage_faqs on public.faqs;
create policy anon_read_enabled_faqs on public.faqs for select to anon using(is_enabled);
create policy admin_read_faqs on public.faqs for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_insert_faqs on public.faqs for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_faqs on public.faqs for update to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_faqs on public.faqs for delete to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

create or replace function public.submit_trade_in(p_payload jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
 if jsonb_typeof(p_payload)<>'object' then raise exception 'Invalid submission'; end if;
 if length(trim(coalesce(p_payload->>'full_name','')))<2 then raise exception 'Invalid name'; end if;
 if length(trim(coalesce(p_payload->>'phone','')))<8 then raise exception 'Invalid phone'; end if;
 if length(trim(coalesce(p_payload->>'brand','')))=0 or length(trim(coalesce(p_payload->>'model','')))=0 then raise exception 'Vehicle brand and model are required'; end if;
 if coalesce(jsonb_array_length(p_payload->'photos'),0)>8 then raise exception 'Too many photos'; end if;
 insert into public.trade_in_requests(full_name,phone,email,brand,model,variant,year,mileage_km,fuel_type,transmission,color,city,registration_city,expected_price_pkr,condition,accident_history,wants_trade_for_new,photos)
 values(trim(p_payload->>'full_name'),trim(p_payload->>'phone'),nullif(p_payload->>'email',''),trim(p_payload->>'brand'),trim(p_payload->>'model'),p_payload->>'variant',(p_payload->>'year')::integer,nullif(p_payload->>'mileage_km','')::integer,p_payload->>'fuel_type',p_payload->>'transmission',p_payload->>'color',p_payload->>'city',p_payload->>'registration_city',nullif(p_payload->>'expected_price_pkr','')::bigint,p_payload->>'condition',coalesce((p_payload->>'accident_history')::boolean,false),coalesce((p_payload->>'wants_trade_for_new')::boolean,false),coalesce(array(select jsonb_array_elements_text(p_payload->'photos')),'{}'))
 returning id into v_id;
 return v_id;
end $$;
