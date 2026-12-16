-- =========================================================
-- Row Level Security
-- =========================================================
alter table public.profiles        enable row level security;
alter table public.categories      enable row level security;
alter table public.suppliers       enable row level security;
alter table public.products        enable row level security;
alter table public.sales           enable row level security;
alter table public.sale_items      enable row level security;
alter table public.purchases       enable row level security;
alter table public.purchase_items  enable row level security;
alter table public.stock_movements enable row level security;

-- ---------------------------------------------------------
-- profiles
-- ---------------------------------------------------------
drop policy if exists "profiles_self_read" on public.profiles;
create policy "profiles_self_read" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------
-- categories / suppliers / products
-- Everyone (authenticated) can read.
-- Only admins can write.
-- ---------------------------------------------------------
drop policy if exists "categories_read" on public.categories;
create policy "categories_read" on public.categories
  for select using (auth.role() = 'authenticated');

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "suppliers_read" on public.suppliers;
create policy "suppliers_read" on public.suppliers
  for select using (auth.role() = 'authenticated');

drop policy if exists "suppliers_admin_write" on public.suppliers;
create policy "suppliers_admin_write" on public.suppliers
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products_read" on public.products;
create policy "products_read" on public.products
  for select using (auth.role() = 'authenticated');

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- Employees need to update product quantity during stock-out and POS sales
drop policy if exists "products_update_authenticated" on public.products;
create policy "products_update_authenticated" on public.products
  for update using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ---------------------------------------------------------
-- sales / sale_items
-- Any authenticated user can create a sale (employee POS).
-- Users can read their own sales; admins can read all.
-- ---------------------------------------------------------
drop policy if exists "sales_read_own_or_admin" on public.sales;
create policy "sales_read_own_or_admin" on public.sales
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "sales_insert_own" on public.sales;
create policy "sales_insert_own" on public.sales
  for insert with check (user_id = auth.uid());

drop policy if exists "sale_items_read" on public.sale_items;
create policy "sale_items_read" on public.sale_items
  for select using (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and (s.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "sale_items_insert" on public.sale_items;
create policy "sale_items_insert" on public.sale_items
  for insert with check (
    exists (
      select 1 from public.sales s
      where s.id = sale_id and s.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------
-- purchases / purchase_items — same pattern as sales
-- ---------------------------------------------------------
drop policy if exists "purchases_read_own_or_admin" on public.purchases;
create policy "purchases_read_own_or_admin" on public.purchases
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "purchases_insert_own" on public.purchases;
create policy "purchases_insert_own" on public.purchases
  for insert with check (user_id = auth.uid());

drop policy if exists "purchase_items_read" on public.purchase_items;
create policy "purchase_items_read" on public.purchase_items
  for select using (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and (p.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "purchase_items_insert" on public.purchase_items;
create policy "purchase_items_insert" on public.purchase_items
  for insert with check (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_id and p.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------
-- stock_movements
-- Read: authenticated. Insert: authenticated.
-- ---------------------------------------------------------
drop policy if exists "movements_read" on public.stock_movements;
create policy "movements_read" on public.stock_movements
  for select using (auth.role() = 'authenticated');

drop policy if exists "movements_insert" on public.stock_movements;
create policy "movements_insert" on public.stock_movements
  for insert with check (auth.role() = 'authenticated');

-- ---------------------------------------------------------
-- Explicit table grants (required by Supabase)
-- ---------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;