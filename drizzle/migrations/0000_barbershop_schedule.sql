create extension if not exists btree_gist;

create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- The first signed-in account to open the panel becomes the owner.
create or replace function public.claim_owner()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    return true;
  end if;
  perform pg_advisory_xact_lock(724211);
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (auth.uid(), 'admin');
    return true;
  end if;
  return false;
end $$;
revoke execute on function public.claim_owner() from public, anon;
grant execute on function public.claim_owner() to authenticated;

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  duration_min integer not null check (duration_min > 0),
  price_cents integer not null check (price_cents >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create table public.barbers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  note text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  external_calendar_id text,
  created_at timestamptz not null default now()
);
create table public.business_hours (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 0 and 6), -- 0 = domingo
  opens time not null,
  closes time not null,
  check (closes > opens)
);
create index business_hours_weekday_idx on public.business_hours (weekday);

grant select on public.services, public.barbers, public.business_hours to anon, authenticated;
grant all on public.services, public.barbers, public.business_hours to service_role;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.business_hours enable row level security;
create policy "Anyone can read services" on public.services for select to anon, authenticated using (true);
create policy "Anyone can read barbers" on public.barbers for select to anon, authenticated using (true);
create policy "Anyone can read business hours" on public.business_hours for select to anon, authenticated using (true);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id),
  barber_id uuid not null references public.barbers(id),
  service_name text not null,
  price_cents integer not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  customer_name text not null,
  customer_whatsapp text not null,
  barber_chosen_by_customer boolean not null default false,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  consent_at timestamptz not null,
  source text not null default 'site',
  external_calendar_event_id text,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  constraint appointments_no_overlap exclude using gist (
    barber_id with =, tstzrange(starts_at, ends_at) with &&
  ) where (status = 'confirmed')
);
create index appointments_starts_at_idx on public.appointments (starts_at);
create index appointments_service_id_idx on public.appointments (service_id);
grant select, update on public.appointments to authenticated;
grant all on public.appointments to service_role;
alter table public.appointments enable row level security;
create policy "Owner reads appointments" on public.appointments for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Owner updates appointments" on public.appointments for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.time_blocks (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid references public.barbers(id) on delete cascade, -- null = barbearia inteira
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '',
  external_calendar_event_id text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index time_blocks_starts_at_idx on public.time_blocks (starts_at);
create index time_blocks_barber_id_idx on public.time_blocks (barber_id);
grant select, insert, delete on public.time_blocks to authenticated;
grant all on public.time_blocks to service_role;
alter table public.time_blocks enable row level security;
create policy "Owner reads blocks" on public.time_blocks for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Owner creates blocks" on public.time_blocks for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Owner deletes blocks" on public.time_blocks for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Occupied intervals without customer data, for the public availability check.
create or replace function public.busy_intervals(_from timestamptz, _to timestamptz)
returns table (barber_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.barber_id, a.starts_at, a.ends_at from public.appointments a
   where a.status = 'confirmed' and a.starts_at < _to and a.ends_at > _from
     and _to - _from <= interval '2 days'
  union all
  select b.barber_id, b.starts_at, b.ends_at from public.time_blocks b
   where b.starts_at < _to and b.ends_at > _from
     and _to - _from <= interval '2 days'
$$;
grant execute on function public.busy_intervals(timestamptz, timestamptz) to anon, authenticated, service_role;

insert into public.services (name, description, duration_min, price_cents, sort_order) values
  ('Corte', 'Tesoura, máquina ou os dois. Lavagem inclusa.', 30, 4500, 1),
  ('Barba', 'Toalha quente, desenho e acabamento.', 30, 3500, 2),
  ('Corte + barba', 'O combo de quem já vem com tempo.', 60, 7000, 3),
  ('Corte infantil', 'Até 10 anos. Sem pressa, no ritmo da criança.', 30, 3800, 4),
  ('Pigmentação ou luzes', 'Conversa antes pra alinhar o resultado.', 90, 12000, 5);
insert into public.barbers (id, name, note, sort_order) values
  ('11111111-1111-4111-8111-111111111111', 'Marcelo', 'Dono da casa. Corta desde 2009.', 1),
  ('22222222-2222-4222-8222-222222222222', 'Dudu', 'Degradê e barba desenhada são com ele.', 2);
insert into public.business_hours (weekday, opens, closes) values
  (2, '09:00', '12:00'), (2, '13:30', '19:00'),
  (3, '09:00', '12:00'), (3, '13:30', '19:00'),
  (4, '09:00', '12:00'), (4, '13:30', '19:00'),
  (5, '09:00', '12:00'), (5, '13:30', '20:00'),
  (6, '08:30', '17:00');