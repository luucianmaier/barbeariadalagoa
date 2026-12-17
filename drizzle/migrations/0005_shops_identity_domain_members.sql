alter table public.shops
  add column domain text unique check (domain = lower(domain)),
  add column city text not null default '',
  add column address_line text not null default '',
  add column address_city text not null default '',
  add column map_query text not null default '',
  add column map_lat double precision,
  add column map_lng double precision,
  add column whatsapp text not null default '',
  add column whatsapp_display text not null default '',
  add column instagram text not null default '',
  add column instagram_url text not null default '',
  add column hero_photo_url text,
  add column team_backdrop_url text;

update public.shops set
  city = 'Guarapuava · PR',
  address_line = 'Rua Saldanha Marinho, 1480 — Centro',
  address_city = 'Guarapuava, PR · 85010-290',
  map_query = 'Rua Saldanha Marinho, 1480, Centro, Guarapuava, PR',
  map_lat = -25.3945238,
  map_lng = -51.4699484,
  whatsapp = '5542984217498',
  whatsapp_display = '(42) 98421-7498',
  instagram = '@barbeariadalagoa',
  instagram_url = 'https://www.instagram.com/barbeariadalagoa'
where id = '33333333-3333-4333-8333-333333333333';

alter table public.barbers add column photo_url text;
grant select (shop_id, photo_url) on public.barbers to anon, authenticated;

-- Who manages which shop.
create table public.shop_members (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);
create index shop_members_user_id_idx on public.shop_members (user_id, shop_id);
grant select on public.shop_members to authenticated;
grant all on public.shop_members to service_role;
alter table public.shop_members enable row level security;
create policy "Members read own memberships" on public.shop_members for select to authenticated
  using (user_id = (select auth.uid()));

insert into public.shop_members (shop_id, user_id)
  select '33333333-3333-4333-8333-333333333333', user_id from public.user_roles where role = 'admin'
  on conflict do nothing;

create or replace function public.user_shop_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select shop_id from public.shop_members where user_id = auth.uid()
$$;
revoke execute on function public.user_shop_ids() from public, anon;
grant execute on function public.user_shop_ids() to authenticated, service_role;

-- Panel access: the allowlist says which shop each e-mail manages.
create or replace function public.claim_owner()
returns boolean language plpgsql security definer set search_path = public as $$
declare
  _email text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if auth.uid() is null then return false; end if;
  if _email <> '' then
    insert into public.shop_members (shop_id, user_id)
      select shop_id, auth.uid() from public.panel_owner_emails where email = _email
      on conflict do nothing;
  end if;
  if exists (select 1 from public.shop_members where user_id = auth.uid()) then
    -- kept for code that still checks has_role(..., 'admin')
    insert into public.user_roles (user_id, role) values (auth.uid(), 'admin')
      on conflict (user_id, role) do nothing;
    return true;
  end if;
  return false;
end $$;
revoke execute on function public.claim_owner() from public, anon;
grant execute on function public.claim_owner() to authenticated;

-- Members read their own shop row (includes owner_email); visitors use shop_for_host.
grant select on public.shops to authenticated;
create policy "Members read own shop" on public.shops for select to authenticated
  using (id in (select public.user_shop_ids()));

-- Public identity of the shop served on a host. A host no shop claims falls back to the oldest active shop.
create or replace function public.shop_for_host(_host text)
returns table (
  id uuid, slug text, name text, city text, address_line text, address_city text, map_query text,
  map_lat double precision, map_lng double precision, whatsapp text, whatsapp_display text,
  instagram text, instagram_url text, hero_photo_url text, team_backdrop_url text
) language sql stable security definer set search_path = public as $$
  select s.id, s.slug, s.name, s.city, s.address_line, s.address_city, s.map_query,
         s.map_lat, s.map_lng, s.whatsapp, s.whatsapp_display,
         s.instagram, s.instagram_url, s.hero_photo_url, s.team_backdrop_url
    from public.shops s
   where s.status = 'active'
     and (
       s.domain = lower(_host)
       or (
         not exists (select 1 from public.shops d where d.domain = lower(_host))
         and s.id = (select f.id from public.shops f where f.status = 'active' order by f.created_at, f.id limit 1)
       )
     )
   limit 1
$$;
grant execute on function public.shop_for_host(text) to anon, authenticated, service_role;

-- Occupied intervals of one shop, without customer data.
create or replace function public.busy_intervals(_shop_id uuid, _from timestamptz, _to timestamptz)
returns table (barber_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.barber_id, a.starts_at, a.ends_at from public.appointments a
   where a.shop_id = _shop_id and a.status = 'confirmed' and a.starts_at < _to and a.ends_at > _from
     and _to - _from <= interval '2 days'
  union all
  select b.barber_id, b.starts_at, b.ends_at from public.time_blocks b
   where b.shop_id = _shop_id and b.starts_at < _to and b.ends_at > _from
     and _to - _from <= interval '2 days'
$$;
grant execute on function public.busy_intervals(uuid, timestamptz, timestamptz) to anon, authenticated, service_role;

-- Owner policies now follow shop membership.
drop policy "Signed-in read active services, owner reads all" on public.services;
create policy "Signed-in read active services, members read their shop" on public.services for select to authenticated
  using (active or shop_id in (select public.user_shop_ids()));

drop policy "Signed-in read active barbers, owner reads all" on public.barbers;
create policy "Signed-in read active barbers, members read their shop" on public.barbers for select to authenticated
  using (active or shop_id in (select public.user_shop_ids()));

drop policy "Owner reads appointments" on public.appointments;
drop policy "Owner updates appointments" on public.appointments;
create policy "Members read their shop appointments" on public.appointments for select to authenticated
  using (shop_id in (select public.user_shop_ids()));
create policy "Members update their shop appointments" on public.appointments for update to authenticated
  using (shop_id in (select public.user_shop_ids()))
  with check (shop_id in (select public.user_shop_ids()));

drop policy "Owner reads blocks" on public.time_blocks;
drop policy "Owner creates blocks" on public.time_blocks;
drop policy "Owner deletes blocks" on public.time_blocks;
create policy "Members read their shop blocks" on public.time_blocks for select to authenticated
  using (shop_id in (select public.user_shop_ids()));
create policy "Members create their shop blocks" on public.time_blocks for insert to authenticated
  with check (shop_id in (select public.user_shop_ids()));
create policy "Members delete their shop blocks" on public.time_blocks for delete to authenticated
  using (shop_id in (select public.user_shop_ids()));