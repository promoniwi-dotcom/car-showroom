create table if not exists private.admin_bootstrap (
  singleton boolean primary key default true check(singleton),
  owner_email text,
  created_at timestamptz not null default now()
);
insert into private.admin_bootstrap(singleton,owner_email) values(true,null)
on conflict(singleton) do nothing;
revoke all on private.admin_bootstrap from public,anon,authenticated;

create or replace function private.admin_setup_complete()
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles where role='admin');
$$;
revoke all on function private.admin_setup_complete() from public;
grant execute on function private.admin_setup_complete() to anon,authenticated;

create or replace function public.admin_setup_complete()
returns boolean language sql stable security invoker set search_path = '' as $$
 select private.admin_setup_complete();
$$;
grant execute on function public.admin_setup_complete() to anon,authenticated;

create or replace function private.claim_initial_admin()
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_email text;
begin
 if (select auth.uid()) is null then raise exception 'Sign in first'; end if;
 select lower(trim(owner_email)) into v_email from private.admin_bootstrap where singleton=true;
 if v_email is null or v_email='' then raise exception 'Owner email bootstrap is not configured'; end if;
 if lower(coalesce((select auth.jwt()->>'email'),'')) <> v_email then
   raise exception 'This email is not authorized to initialize the showroom admin';
 end if;
 if exists(select 1 from public.profiles where role='admin') then
   raise exception 'Showroom admin is already initialized';
 end if;
 update public.profiles set role='admin' where id=(select auth.uid());
 if not found then raise exception 'Profile not found'; end if;
 return true;
end $$;
revoke all on function private.claim_initial_admin() from public;
grant execute on function private.claim_initial_admin() to authenticated;

create or replace function public.claim_initial_admin()
returns boolean language sql security invoker set search_path = '' as $$
 select private.claim_initial_admin();
$$;
grant execute on function public.claim_initial_admin() to authenticated;
