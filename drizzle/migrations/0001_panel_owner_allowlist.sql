create table public.panel_owner_emails (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
grant all on public.panel_owner_emails to service_role;
alter table public.panel_owner_emails enable row level security;
-- No policies on purpose: only the claim_owner function and service code read this list.

insert into public.panel_owner_emails (email) values ('lucianmaier513@gmail.com');

create or replace function public.claim_owner()
returns boolean language plpgsql security definer set search_path = public as $$
declare
  _email text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    return true;
  end if;
  if _email <> '' and exists (select 1 from public.panel_owner_emails where email = _email) then
    insert into public.user_roles (user_id, role) values (auth.uid(), 'admin')
    on conflict (user_id, role) do nothing;
    return true;
  end if;
  return false;
end $$;
revoke execute on function public.claim_owner() from public, anon;
grant execute on function public.claim_owner() to authenticated;