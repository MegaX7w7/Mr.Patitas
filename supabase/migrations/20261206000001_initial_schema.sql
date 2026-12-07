create extension if not exists pgcrypto;
create extension if not exists unaccent;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'product_species') then
    create type public.product_species as enum ('DOG', 'CAT', 'BOTH', 'UNSPECIFIED');
  end if;
end $$;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (sku ~ '^SKU[0-9]{3,}$'),
  display_name text not null check (char_length(trim(display_name)) > 0),
  name_is_proposed boolean not null default true,
  category text not null check (char_length(trim(category)) > 0),
  category_source text not null check (char_length(trim(category_source)) > 0),
  species public.product_species not null default 'UNSPECIFIED',
  species_evidence text not null default '',
  source_characteristics text not null,
  normalized_characteristics text not null,
  materials text[] not null default '{}',
  attributes text[] not null default '{}',
  tags text[] not null default '{}',
  price_cop integer not null check (price_cop >= 0),
  currency_code text not null default 'COP',
  currency_is_assumed boolean not null default true,
  stock integer not null check (stock >= 0),
  image_key text not null,
  image_alt text not null,
  image_is_illustrative boolean not null default true,
  is_active boolean not null default true,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_price_cop on public.products (price_cop);
create index if not exists idx_products_category_active on public.products (category, is_active);
create index if not exists idx_products_species on public.products (species);
create index if not exists idx_products_stock on public.products (stock);
create index if not exists idx_products_search_vector on public.products using gin (search_vector);
create index if not exists idx_products_materials on public.products using gin (materials);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cart_items_user_product_unique unique (user_id, product_id)
);

create index if not exists idx_cart_items_user_id on public.cart_items (user_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'INITIATED' check (status in ('INITIATED')),
  total_cop integer not null check (total_cop >= 0),
  item_count integer not null check (item_count > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders (user_id, created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  sku_snapshot text not null,
  name_snapshot text not null,
  unit_price_cop integer not null check (unit_price_cop >= 0),
  quantity integer not null check (quantity > 0),
  subtotal_cop integer not null check (subtotal_cop >= 0)
);

create index if not exists idx_order_items_order_id on public.order_items (order_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.update_product_search_vector()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('spanish', unaccent(coalesce(new.sku, ''))), 'A') ||
    setweight(to_tsvector('spanish', unaccent(coalesce(new.display_name, ''))), 'A') ||
    setweight(to_tsvector('spanish', unaccent(coalesce(new.category, '') || ' ' || coalesce(new.category_source, ''))), 'B') ||
    setweight(to_tsvector('spanish', unaccent(coalesce(new.species_evidence, '') || ' ' || array_to_string(new.materials, ' ') || ' ' || array_to_string(new.attributes, ' '))), 'B') ||
    setweight(to_tsvector('spanish', unaccent(coalesce(new.source_characteristics, '') || ' ' || coalesce(new.normalized_characteristics, '') || ' ' || array_to_string(new.tags, ' '))), 'C');
  return new;
end;
$$;

create or replace function public.validate_cart_item_stock()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_stock integer;
  v_active boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select p.stock, p.is_active
    into v_stock, v_active
    from public.products p
   where p.id = new.product_id;

  if not found or not v_active then
    raise exception 'El producto solicitado no está disponible.' using errcode = 'P0002';
  end if;

  if new.quantity <= 0 then
    raise exception 'La cantidad solicitada debe ser un número entero positivo.' using errcode = '22023';
  end if;

  if new.quantity > v_stock then
    raise exception 'La cantidad solicitada (%) supera el stock disponible (%).', new.quantity, v_stock
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_search_vector on public.products;
create trigger trg_products_search_vector
  before insert or update on public.products
  for each row execute function public.update_product_search_vector();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_cart_items_validate_stock on public.cart_items;
create trigger trg_cart_items_validate_stock
  before insert or update of quantity, product_id on public.cart_items
  for each row execute function public.validate_cart_item_stock();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.upsert_cart_item(
  p_product_id uuid,
  p_quantity integer
)
returns public.cart_items
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_stock integer;
  v_active boolean;
  v_row public.cart_items;
begin
  if v_user_id is null then
    raise exception 'Debe iniciar sesión para modificar el carrito.' using errcode = '42501';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La cantidad debe ser un entero positivo.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  select stock, is_active
    into v_stock, v_active
    from public.products
   where id = p_product_id
   for share;

  if not found or not v_active then
    raise exception 'Producto no encontrado o inactivo.' using errcode = 'P0002';
  end if;

  if p_quantity > v_stock then
    raise exception 'La cantidad solicitada (%) supera el stock disponible (%).', p_quantity, v_stock
      using errcode = 'P0001';
  end if;

  insert into public.cart_items (user_id, product_id, quantity)
  values (v_user_id, p_product_id, p_quantity)
  on conflict (user_id, product_id)
  do update set quantity = excluded.quantity, updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.initiate_order_from_cart()
returns table (
  order_id uuid,
  total_cop integer,
  item_count integer,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_total_cop integer := 0;
  v_item_count integer := 0;
  v_created_at timestamptz;
  v_rec record;
begin
  if v_user_id is null then
    raise exception 'Solo un cliente autenticado puede iniciar el proceso de pedido.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  for v_rec in
    select
      c.product_id,
      c.quantity,
      p.sku,
      p.display_name,
      p.price_cop,
      p.stock,
      p.is_active
    from public.cart_items c
    join public.products p on p.id = c.product_id
    where c.user_id = v_user_id
    order by c.product_id
    for update of c, p
  loop
    if not v_rec.is_active then
      raise exception 'El producto % ya no está disponible.', v_rec.sku using errcode = 'P0002';
    end if;

    if v_rec.quantity <= 0 or v_rec.quantity > v_rec.stock then
      raise exception 'Stock insuficiente para % (solicitado: %, disponible: %).',
        v_rec.sku, v_rec.quantity, v_rec.stock using errcode = 'P0001';
    end if;

    v_total_cop := v_total_cop + (v_rec.price_cop * v_rec.quantity);
    v_item_count := v_item_count + v_rec.quantity;
  end loop;

  if v_item_count = 0 then
    raise exception 'El carrito está vacío. Agregue al menos un artículo antes de iniciar un pedido.'
      using errcode = 'P0001';
  end if;

  insert into public.orders (user_id, status, total_cop, item_count)
  values (v_user_id, 'INITIATED', v_total_cop, v_item_count)
  returning id, orders.created_at into v_order_id, v_created_at;

  insert into public.order_items (
    order_id,
    product_id,
    sku_snapshot,
    name_snapshot,
    unit_price_cop,
    quantity,
    subtotal_cop
  )
  select
    v_order_id,
    c.product_id,
    p.sku,
    p.display_name,
    p.price_cop,
    c.quantity,
    p.price_cop * c.quantity
  from public.cart_items c
  join public.products p on p.id = c.product_id
  where c.user_id = v_user_id;

  update public.products p
     set stock = p.stock - c.quantity,
         updated_at = now()
    from public.cart_items c
   where c.user_id = v_user_id
     and p.id = c.product_id;

  delete from public.cart_items where user_id = v_user_id;

  return query select v_order_id, v_total_cop, v_item_count, 'INITIATED'::text, v_created_at;
end;
$$;

create or replace function public.search_products_server(
  p_query text default '',
  p_category text default null,
  p_species public.product_species default null,
  p_min_price integer default null,
  p_max_price integer default null,
  p_in_stock_only boolean default false,
  p_limit integer default 20,
  p_offset integer default 0
)
returns setof public.products
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select p.*
  from public.products p
  where p.is_active = true
    and (p_category is null or p.category = p_category)
    and (
      p_species is null
      or p.species = p_species
      or (p_species in ('DOG', 'CAT') and p.species = 'BOTH')
    )
    and (p_min_price is null or p.price_cop >= p_min_price)
    and (p_max_price is null or p.price_cop <= p_max_price)
    and (not p_in_stock_only or p.stock > 0)
    and (
      coalesce(trim(p_query), '') = ''
      or upper(p.sku) = upper(regexp_replace(coalesce(trim(p_query), ''), '[^A-Za-z0-9]', '', 'g'))
      or p.search_vector @@ websearch_to_tsquery('spanish', unaccent(trim(p_query)))
    )
  order by
    case when upper(p.sku) = upper(regexp_replace(coalesce(trim(p_query), ''), '[^A-Za-z0-9]', '', 'g')) then 0 else 1 end,
    case
      when coalesce(trim(p_query), '') <> ''
      then ts_rank_cd(p.search_vector, websearch_to_tsquery('spanish', unaccent(trim(p_query))))
      else 0
    end desc,
    p.display_name asc,
    p.sku asc
  limit least(greatest(coalesce(p_limit, 20), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on public.products from public, anon, authenticated;
revoke all on public.profiles from public, anon, authenticated;
revoke all on public.cart_items from public, anon, authenticated;
revoke all on public.orders from public, anon, authenticated;
revoke all on public.order_items from public, anon, authenticated;

revoke execute on function public.upsert_cart_item(uuid, integer) from public, anon;
revoke execute on function public.initiate_order_from_cart() from public, anon;
revoke execute on function public.search_products_server(text, text, public.product_species, integer, integer, boolean, integer, integer) from public;

grant select on public.products to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;

grant execute on function public.upsert_cart_item(uuid, integer) to authenticated;
grant execute on function public.initiate_order_from_cart() to authenticated;
grant execute on function public.search_products_server(text, text, public.product_species, integer, integer, boolean, integer, integer) to anon, authenticated;

drop policy if exists "products_select_active" on public.products;
create policy "products_select_active"
  on public.products
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "cart_items_select_own" on public.cart_items;
create policy "cart_items_select_own"
  on public.cart_items
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "cart_items_insert_own" on public.cart_items;
create policy "cart_items_insert_own"
  on public.cart_items
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "cart_items_update_own" on public.cart_items;
create policy "cart_items_update_own"
  on public.cart_items
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "cart_items_delete_own" on public.cart_items;
create policy "cart_items_delete_own"
  on public.cart_items
  for delete
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own"
  on public.orders
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "order_items_select_own" on public.order_items;
create policy "order_items_select_own"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.user_id = auth.uid()
    )
  );
