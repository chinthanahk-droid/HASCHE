create function my_role() returns user_role language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() and active $$;

create function can_see(u uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(my_role() is not null and (
    u = auth.uid() or my_role() = 'admin' or
    (my_role() = 'leader' and exists(select 1 from profiles where id = u and leader_id = auth.uid()))
  ), false) $$;

do $$ declare t text; begin
  foreach t in array array['profiles','teams','company_settings','products','product_costs','stock','stock_movements','customers','orders','order_items','order_status_history']
  loop execute format('alter table %I enable row level security', t); end loop;
end $$;

-- Anything without a policy is denied. Stock and order writes will use server functions (phases 4-5).
create policy p_read on profiles for select using (id = auth.uid() or can_see(id));
create policy p_admin on profiles for update using (my_role() = 'admin') with check (my_role() = 'admin');
create policy t_read on teams for select using (can_see(leader_id));
create policy t_admin on teams for all using (my_role() = 'admin') with check (my_role() = 'admin');
create policy c_read on company_settings for select using (can_see(user_id));
create policy c_add on company_settings for insert with check (user_id = auth.uid() and my_role() is not null);
create policy c_edit on company_settings for update using (user_id = auth.uid() and my_role() is not null) with check (user_id = auth.uid());
create policy pr_read on products for select using (my_role() is not null);
create policy pr_admin on products for all using (my_role() = 'admin') with check (my_role() = 'admin');
create policy pc_admin on product_costs for all using (my_role() = 'admin') with check (my_role() = 'admin');
create policy s_read on stock for select using (my_role() = 'admin' or (owner_id is not null and can_see(owner_id)));
create policy sm_read on stock_movements for select using (my_role() = 'admin' or can_see(from_owner) or can_see(to_owner));
create policy cu_read on customers for select using (can_see(seller_id));
create policy o_read on orders for select using (can_see(seller_id));
create policy oi_read on order_items for select using (exists(select 1 from orders o where o.id = order_id));
create policy oh_read on order_status_history for select using (exists(select 1 from orders o where o.id = order_id));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('logos','logos',false,1048576,array['image/png','image/jpeg']);
create policy logo_read on storage.objects for select using (bucket_id='logos' and can_see(((storage.foldername(name))[1])::uuid));
create policy logo_add on storage.objects for insert with check (bucket_id='logos' and (storage.foldername(name))[1]=auth.uid()::text and my_role() is not null);
create policy logo_edit on storage.objects for update using (bucket_id='logos' and (storage.foldername(name))[1]=auth.uid()::text and my_role() is not null);
