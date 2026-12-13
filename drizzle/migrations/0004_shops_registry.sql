create table public.shops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  owner_email text check (owner_email = lower(owner_email)),
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now()
);
grant all on public.shops to service_role;
alter table public.shops enable row level security;
-- No policies on purpose: owner_email is private, only server code with the service client reads this table.
comment on table public.shops is 'One row per barbershop (tenant). owner_email receives the booking notices of that shop.';

insert into public.shops (id, slug, name, owner_email) values
  ('33333333-3333-4333-8333-333333333333', 'barbearia-da-lagoa', 'Barbearia da Lagoa', 'lucianmaier513@gmail.com');

alter table public.services add column shop_id uuid not null default '33333333-3333-4333-8333-333333333333' references public.shops(id);
alter table public.barbers add column shop_id uuid not null default '33333333-3333-4333-8333-333333333333' references public.shops(id);
alter table public.business_hours add column shop_id uuid not null default '33333333-3333-4333-8333-333333333333' references public.shops(id);
alter table public.appointments add column shop_id uuid not null default '33333333-3333-4333-8333-333333333333' references public.shops(id);
alter table public.time_blocks add column shop_id uuid not null default '33333333-3333-4333-8333-333333333333' references public.shops(id);
alter table public.panel_owner_emails add column shop_id uuid not null default '33333333-3333-4333-8333-333333333333' references public.shops(id);

create index services_shop_id_idx on public.services (shop_id);
create index barbers_shop_id_idx on public.barbers (shop_id);
create index business_hours_shop_id_idx on public.business_hours (shop_id);
create index appointments_shop_id_starts_at_idx on public.appointments (shop_id, starts_at);
create index time_blocks_shop_id_idx on public.time_blocks (shop_id);
create index panel_owner_emails_shop_id_idx on public.panel_owner_emails (shop_id);