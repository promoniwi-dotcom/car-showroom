create extension if not exists pgcrypto;
create schema if not exists private;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text,
 role text not null default 'customer' check(role in ('customer','admin')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy profiles_select_own on public.profiles for select to authenticated using(id=(select auth.uid()));
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id,email,role) values(new.id,new.email,'customer')
 on conflict(id) do update set email=excluded.email;
 return new;
end $$;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute function public.handle_new_user();

create table public.cars (
 id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null,
 brand text not null, model text not null, variant text,
 year integer not null check(year between 1950 and 2100),
 condition text not null check(condition in ('new','used')),
 is_certified boolean not null default false, price_pkr bigint not null check(price_pkr>=0),
 status text not null default 'available' check(status in ('available','reserved','sold')),
 is_featured boolean not null default false, is_published boolean not null default false,
 mileage_km integer not null default 0 check(mileage_km>=0),
 fuel_type text not null check(fuel_type in ('petrol','diesel','hybrid','electric')),
 transmission text not null check(transmission in ('automatic','manual')),
 transmission_detail text, engine_cc integer, engine_detail text, power text, color text,
 body_type text not null check(body_type in ('sedan','suv','hatchback','crossover','coupe','pickup','other')),
 registration_city text, city text not null, location_label text, ownership text, assembly text,
 features text[] not null default '{}', description text, description_ur text,
 inspection_score numeric(4,2), inspection_date date, inspection_report_url text, video_url text,
 view_count bigint not null default 0, sold_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index cars_published_created_idx on public.cars(is_published,created_at desc);
create index cars_filters_idx on public.cars(condition,brand,city,body_type,price_pkr);
create index cars_featured_idx on public.cars(is_featured) where is_published;
alter table public.cars enable row level security;
create policy public_read_published_cars on public.cars for select to anon,authenticated using(is_published or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_manage_cars on public.cars for all to authenticated using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')) with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
grant select on public.cars to anon,authenticated;
grant update(view_count) on public.cars to anon,authenticated;
create policy increment_public_car_views on public.cars for update to anon,authenticated using(is_published) with check(is_published);

create table public.car_images (
 id uuid primary key default gen_random_uuid(), car_id uuid not null references public.cars(id) on delete cascade,
 storage_path text not null, url text not null, alt_text text, sort_order integer not null default 0,
 is_cover boolean not null default false, created_at timestamptz not null default now()
);
create index car_images_car_order_idx on public.car_images(car_id,sort_order);
alter table public.car_images enable row level security;
create policy public_read_published_car_images on public.car_images for select to anon,authenticated
using(exists(select 1 from public.cars c where c.id=car_id and (c.is_published or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))));
create policy admin_manage_car_images on public.car_images for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
grant select on public.car_images to anon,authenticated;

create table public.inquiries (
 id uuid primary key default gen_random_uuid(), car_id uuid references public.cars(id) on delete set null,
 name text not null, phone text not null, email text,
 subject text check(subject in ('car_availability_pricing','bank_financing_emi','trade_in_valuation','showroom_visit','general')),
 message text, source text not null default 'website_form' check(source in ('website_form','whatsapp','ai_chatbot')),
 status text not null default 'new' check(status in ('new','contacted','closed')), internal_notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index inquiries_created_idx on public.inquiries(created_at desc);
alter table public.inquiries enable row level security;
create policy admin_manage_inquiries on public.inquiries for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy public_submit_inquiries on public.inquiries for insert to anon,authenticated with check(status='new' and internal_notes is null);

create table public.test_drives (
 id uuid primary key default gen_random_uuid(), car_id uuid not null references public.cars(id) on delete restrict,
 full_name text not null, phone text not null, email text, preferred_date date not null,
 time_slot text not null check(time_slot in ('10:00 AM','12:00 PM','2:00 PM','4:00 PM','6:00 PM')),
 location_type text not null check(location_type in ('showroom','home')), notes text,
 status text not null default 'pending' check(status in ('pending','confirmed','completed','cancelled')),
 admin_notes text, license_consent boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index test_drives_date_idx on public.test_drives(preferred_date);
alter table public.test_drives enable row level security;
create policy admin_manage_test_drives on public.test_drives for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy public_submit_test_drives on public.test_drives for insert to anon,authenticated with check(status='pending' and admin_notes is null);

create table public.token_payments (
 id uuid primary key default gen_random_uuid(), booking_ref text not null unique,
 car_id uuid not null references public.cars(id) on delete restrict, full_name text not null,
 phone text not null, cnic text, email text, method text not null check(method in ('jazzcash','easypaisa')),
 wallet_number text not null, amount_pkr bigint not null check(amount_pkr>0),
 transaction_id text, status text not null default 'pending' check(status in ('pending','paid','failed','rejected','refunded')),
 failure_reason text, terms_accepted boolean not null default false, verified_at timestamptz,
 refunded_at timestamptz, admin_notes text, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index token_payments_created_idx on public.token_payments(created_at desc);
create index token_payments_car_idx on public.token_payments(car_id,status);
alter table public.token_payments enable row level security;
create policy admin_manage_token_payments on public.token_payments for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy public_submit_token_payments on public.token_payments for insert to anon,authenticated
with check(status='pending' and verified_at is null and refunded_at is null and admin_notes is null);

create table public.trade_in_requests (
 id uuid primary key default gen_random_uuid(), full_name text not null, phone text not null, email text,
 brand text not null, model text not null, variant text, year integer not null, mileage_km integer,
 fuel_type text check(fuel_type in ('petrol','diesel','hybrid','electric')),
 transmission text check(transmission in ('automatic','manual')), color text, city text, registration_city text,
 expected_price_pkr bigint, condition text check(condition in ('excellent','good','fair')),
 accident_history boolean not null default false, wants_trade_for_new boolean not null default false,
 photos text[] not null default '{}',
 status text not null default 'new' check(status in ('new','evaluating','offer_sent','closed')),
 offer_amount_pkr bigint, offer_message text, internal_notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index trade_ins_created_idx on public.trade_in_requests(created_at desc);
alter table public.trade_in_requests enable row level security;
create policy admin_manage_trade_ins on public.trade_in_requests for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy public_submit_trade_ins on public.trade_in_requests for insert to anon,authenticated
with check(status='new' and offer_amount_pkr is null and offer_message is null and internal_notes is null);

create table public.chat_leads (
 id uuid primary key default gen_random_uuid(), name text, phone text not null, budget_pkr_max bigint,
 interested_car_id uuid references public.cars(id) on delete set null, language text not null default 'en' check(language in ('en','ur')),
 conversation jsonb not null default '[]'::jsonb, inquiry_id uuid references public.inquiries(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table public.chat_leads enable row level security;
create policy admin_manage_chat_leads on public.chat_leads for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy public_submit_chat_leads on public.chat_leads for insert to anon,authenticated with check(true);

create table public.site_settings (
 id integer primary key default 1 check(id=1), showroom_name text not null default 'Elite Motors',
 tagline text, logo_url text, contact_phone text, whatsapp_number text, contact_email text, address text,
 map_url text, working_hours jsonb not null default '[]'::jsonb, social_links jsonb not null default '{}'::jsonb,
 jazzcash_account text, easypaisa_account text, token_amount_pkr bigint not null default 50000,
 token_refund_hours integer not null default 48, refund_policy_text text,
 default_interest_rate numeric(5,2) not null default 16.5, seo_title text, seo_description text,
 updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
create policy admin_manage_site_settings on public.site_settings for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

create table public.chatbot_settings (
 id integer primary key default 1 check(id=1), greeting_en text not null default '',
 greeting_ur text not null default '', handoff_to_whatsapp boolean not null default true,
 bilingual_enabled boolean not null default true, updated_at timestamptz not null default now()
);
alter table public.chatbot_settings enable row level security;
create policy admin_manage_chatbot_settings on public.chatbot_settings for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

create table public.banners (
 id uuid primary key default gen_random_uuid(), title text, subtitle text, image_url text not null,
 link_url text, sort_order integer not null default 0, is_active boolean not null default true,
 created_at timestamptz not null default now()
);
alter table public.banners enable row level security;
create policy public_read_active_banners on public.banners for select to anon,authenticated using(is_active or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_manage_banners on public.banners for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
grant select on public.banners to anon,authenticated;

create table public.team_members (
 id uuid primary key default gen_random_uuid(), name text not null, role_title text, photo_url text,
 sort_order integer not null default 0, is_active boolean not null default true, created_at timestamptz not null default now()
);
alter table public.team_members enable row level security;
create policy public_read_active_team on public.team_members for select to anon,authenticated using(is_active or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_manage_team on public.team_members for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
grant select on public.team_members to anon,authenticated;

create table public.testimonials (
 id uuid primary key default gen_random_uuid(), customer_name text not null,
 rating integer not null check(rating between 1 and 5), body text not null, car_label text,
 is_published boolean not null default false, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
alter table public.testimonials enable row level security;
create policy public_read_published_testimonials on public.testimonials for select to anon,authenticated
using(is_published or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_manage_testimonials on public.testimonials for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
grant select on public.testimonials to anon,authenticated;

create table public.faqs (
 id uuid primary key default gen_random_uuid(),
 category text not null check(category in ('buying','test_drive','payments_token','installments','trade_in','documents')),
 question_en text not null, question_ur text, answer_en text not null, answer_ur text,
 is_enabled boolean not null default true, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
alter table public.faqs enable row level security;
create policy public_read_enabled_faqs on public.faqs for select to anon,authenticated
using(is_enabled or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_manage_faqs on public.faqs for all to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
grant select on public.faqs to anon,authenticated;

create or replace function public.increment_car_view(p_car_id uuid)
returns void language sql security invoker set search_path = '' as $$
 update public.cars set view_count=view_count+1 where id=p_car_id and is_published;
$$;
grant execute on function public.increment_car_view(uuid) to anon,authenticated;

create or replace function public.submit_inquiry(p_car_id uuid,p_name text,p_phone text,p_email text default null,p_subject text default 'general',p_message text default '',p_source text default 'website_form')
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
 if length(trim(coalesce(p_name,'')))<2 or length(p_name)>120 then raise exception 'Invalid name'; end if;
 if length(trim(coalesce(p_phone,'')))<8 or length(p_phone)>24 then raise exception 'Invalid phone'; end if;
 if p_email is not null and p_email<>'' and p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then raise exception 'Invalid email'; end if;
 if p_subject not in ('car_availability_pricing','bank_financing_emi','trade_in_valuation','showroom_visit','general') then raise exception 'Invalid subject'; end if;
 if p_source not in ('website_form','whatsapp','ai_chatbot') then raise exception 'Invalid source'; end if;
 insert into public.inquiries(car_id,name,phone,email,subject,message,source)
 values(p_car_id,trim(p_name),trim(p_phone),nullif(trim(p_email),''),p_subject,nullif(trim(p_message),''),p_source)
 returning id into v_id;
 return v_id;
end $$;
grant insert on public.inquiries to anon,authenticated;
create policy public_submit_inquiries on public.inquiries for insert to anon,authenticated with check(status='new' and internal_notes is null);

create or replace function public.submit_test_drive(p_car_id uuid,p_full_name text,p_phone text,p_email text,p_preferred_date date,p_time_slot text,p_location_type text,p_notes text,p_license_consent boolean)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
 if p_license_consent is not true then raise exception 'Driving licence consent is required'; end if;
 if p_preferred_date<current_date then raise exception 'Preferred date must be today or later'; end if;
 if p_time_slot not in ('10:00 AM','12:00 PM','2:00 PM','4:00 PM','6:00 PM') then raise exception 'Invalid time slot'; end if;
 if p_location_type not in ('showroom','home') then raise exception 'Invalid location'; end if;
 if not exists(select 1 from public.cars where id=p_car_id and is_published and status<>'sold') then raise exception 'Vehicle unavailable'; end if;
 insert into public.test_drives(car_id,full_name,phone,email,preferred_date,time_slot,location_type,notes,license_consent)
 values(p_car_id,trim(p_full_name),trim(p_phone),nullif(trim(p_email),''),p_preferred_date,p_time_slot,p_location_type,nullif(trim(p_notes),''),true)
 returning id into v_id;
 return v_id;
end $$;
grant insert on public.test_drives to anon,authenticated;
create policy public_submit_test_drives on public.test_drives for insert to anon,authenticated with check(status='pending' and admin_notes is null);

create or replace function public.submit_token_payment(p_car_id uuid,p_full_name text,p_phone text,p_cnic text,p_email text,p_method text,p_wallet_number text,p_terms_accepted boolean)
returns table(booking_ref text,amount_pkr bigint,status text)
language plpgsql security invoker set search_path = '' as $$
declare v_ref text; v_amount bigint;
begin
 if p_terms_accepted is not true then raise exception 'Terms must be accepted'; end if;
 if p_method not in ('jazzcash','easypaisa') then raise exception 'Invalid payment method'; end if;
 if not exists(select 1 from public.cars where id=p_car_id and is_published and status='available') then raise exception 'Vehicle unavailable'; end if;
 select token_amount_pkr into v_amount from public.site_settings where id=1;
 v_amount:=coalesce(v_amount,50000);
 v_ref:='EM-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12));
 insert into public.token_payments(booking_ref,car_id,full_name,phone,cnic,email,method,wallet_number,amount_pkr,terms_accepted)
 values(v_ref,p_car_id,trim(p_full_name),trim(p_phone),nullif(trim(p_cnic),''),nullif(trim(p_email),''),p_method,trim(p_wallet_number),v_amount,true);
 return query select v_ref,v_amount,'pending'::text;
end $$;
grant insert on public.token_payments to anon,authenticated;
create policy public_submit_token_payments on public.token_payments for insert to anon,authenticated
with check(status='pending' and verified_at is null and refunded_at is null and admin_notes is null);

create or replace function public.submit_trade_in(p_payload jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
 if jsonb_typeof(p_payload)<>'object' then raise exception 'Invalid submission'; end if;
 insert into public.trade_in_requests(full_name,phone,email,brand,model,variant,year,mileage_km,fuel_type,transmission,color,city,registration_city,expected_price_pkr,condition,accident_history,wants_trade_for_new,photos)
 values(trim(p_payload->>'p_full_name'),trim(p_payload->>'p_phone'),nullif(p_payload->>'p_email',''),trim(p_payload->>'p_brand'),trim(p_payload->>'p_model'),p_payload->>'p_variant',(p_payload->>'p_year')::integer,nullif(p_payload->>'p_mileage_km','')::integer,p_payload->>'p_fuel_type',p_payload->>'p_transmission',p_payload->>'p_color',p_payload->>'p_city',p_payload->>'p_registration_city',nullif(p_payload->>'p_expected_price_pkr','')::bigint,p_payload->>'p_condition',coalesce((p_payload->>'p_accident_history')::boolean,false),coalesce((p_payload->>'p_wants_trade_for_new')::boolean,false),coalesce(array(select jsonb_array_elements_text(p_payload->'p_photos')),'{}'))
 returning id into v_id;
 return v_id;
end $$;
grant insert on public.trade_in_requests to anon,authenticated;
create policy public_submit_trade_ins on public.trade_in_requests for insert to anon,authenticated
with check(status='new' and offer_amount_pkr is null and offer_message is null and internal_notes is null);

create or replace function public.submit_chat_lead(p_name text,p_phone text,p_budget_pkr_max bigint,p_interested_car_id uuid,p_language text,p_conversation jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
 if p_language not in ('en','ur') then raise exception 'Invalid language'; end if;
 if jsonb_typeof(coalesce(p_conversation,'[]'::jsonb))<>'array' then raise exception 'Invalid conversation'; end if;
 insert into public.chat_leads(name,phone,budget_pkr_max,interested_car_id,language,conversation)
 values(nullif(trim(p_name),''),trim(p_phone),p_budget_pkr_max,p_interested_car_id,p_language,coalesce(p_conversation,'[]'::jsonb))
 returning id into v_id;
 return v_id;
end $$;
grant insert on public.chat_leads to anon,authenticated;
create policy public_submit_chat_leads on public.chat_leads for insert to anon,authenticated with check(true);

create or replace function public.admin_dashboard_stats()
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare result jsonb;
begin
 if not exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin') then raise exception 'Admin access required'; end if;
 select jsonb_build_object(
  'total_cars',(select count(*) from public.cars),
  'available',(select count(*) from public.cars where status='available'),
  'sold',(select count(*) from public.cars where status='sold'),
  'reserved',(select count(*) from public.cars where status='reserved'),
  'new_inquiries',(select count(*) from public.inquiries where status='new'),
  'pending_drives',(select count(*) from public.test_drives where status='pending'),
  'pending_tokens',(select count(*) from public.token_payments where status='pending'),
  'inquiries_30d',coalesce((select jsonb_agg(jsonb_build_object('date',d::date,'count',cnt) order by d) from (select date_trunc('day',created_at) d,count(*) cnt from public.inquiries where created_at>=now()-interval '30 days' group by 1) x),'[]'::jsonb),
  'cars_by_body_type',coalesce((select jsonb_agg(jsonb_build_object('body_type',body_type,'count',cnt)) from (select body_type,count(*) cnt from public.cars group by body_type) x),'[]'::jsonb)
 ) into result;
 return result;
end $$;
grant execute on function public.admin_dashboard_stats() to authenticated;

insert into public.site_settings(id) values(1) on conflict do nothing;
insert into public.chatbot_settings(id) values(1) on conflict do nothing;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
 ('car-images','car-images',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('site-assets','site-assets',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('inspection-reports','inspection-reports',false,10485760,array['application/pdf']),
 ('trade-in-photos','trade-in-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy public_read_car_images on storage.objects for select to anon,authenticated using(bucket_id in ('car-images','site-assets'));
create policy admin_upload_car_images on storage.objects for insert to authenticated
with check(bucket_id in ('car-images','site-assets','inspection-reports') and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_update_car_images on storage.objects for update to authenticated
using(bucket_id in ('car-images','site-assets','inspection-reports') and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check(bucket_id in ('car-images','site-assets','inspection-reports') and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy admin_delete_car_images on storage.objects for delete to authenticated
using(bucket_id in ('car-images','site-assets','inspection-reports') and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy public_upload_tradein_photos on storage.objects for insert to anon,authenticated with check(bucket_id='trade-in-photos');

create trigger cars_updated_at before update on public.cars for each row execute function public.set_updated_at();
create trigger inquiries_updated_at before update on public.inquiries for each row execute function public.set_updated_at();
create trigger test_drives_updated_at before update on public.test_drives for each row execute function public.set_updated_at();
create trigger token_payments_updated_at before update on public.token_payments for each row execute function public.set_updated_at();
create trigger trade_ins_updated_at before update on public.trade_in_requests for each row execute function public.set_updated_at();
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
