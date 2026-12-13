drop policy "Anyone can read services" on public.services;
create policy "Visitors read active services" on public.services for select to anon
  using (active);
create policy "Signed-in read active services, owner reads all" on public.services for select to authenticated
  using (active or (select public.has_role((select auth.uid()), 'admin')));

drop policy "Anyone can read barbers" on public.barbers;
create policy "Visitors read active barbers" on public.barbers for select to anon
  using (active);
create policy "Signed-in read active barbers, owner reads all" on public.barbers for select to authenticated
  using (active or (select public.has_role((select auth.uid()), 'admin')));

-- The future calendar link is not public data.
revoke select on public.barbers from anon, authenticated;
grant select (id, name, note, active, sort_order, created_at) on public.barbers to anon, authenticated;