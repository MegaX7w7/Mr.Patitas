create or replace function public.validate_cart_item_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stock integer;
  v_active boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));

  select p.stock, p.is_active
    into v_stock, v_active
    from public.products p
   where p.id = new.product_id;

  if not found or not v_active then
    raise exception 'El producto solicitado no está disponible.' using errcode = 'P0002';
  end if;

  if new.quantity is null or new.quantity <= 0 then
    raise exception 'La cantidad solicitada debe ser un número entero positivo.' using errcode = '22023';
  end if;

  if new.quantity > v_stock then
    raise exception 'La cantidad solicitada (%) supera el stock disponible (%).', new.quantity, v_stock
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create or replace function public.upsert_cart_item(
  p_product_id uuid,
  p_quantity integer
)
returns public.cart_items
language plpgsql
security definer
set search_path = ''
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

  if p_product_id is null then
    raise exception 'Debe indicar un producto válido.' using errcode = '22023';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La cantidad debe ser un entero positivo.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user_id::text, 0));

  select p.stock, p.is_active
    into v_stock, v_active
    from public.products p
   where p.id = p_product_id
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
  do update set quantity = excluded.quantity, updated_at = pg_catalog.now()
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.remove_cart_item(
  p_product_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_deleted integer := 0;
begin
  if v_user_id is null then
    raise exception 'Debe iniciar sesión para modificar el carrito.' using errcode = '42501';
  end if;

  if p_product_id is null then
    raise exception 'Debe indicar un producto válido.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user_id::text, 0));

  delete from public.cart_items
   where user_id = v_user_id
     and product_id = p_product_id;

  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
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
set search_path = ''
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

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user_id::text, 0));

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
         updated_at = pg_catalog.now()
    from public.cart_items c
   where c.user_id = v_user_id
     and p.id = c.product_id;

  delete from public.cart_items where user_id = v_user_id;

  return query select v_order_id, v_total_cop, v_item_count, 'INITIATED'::text, v_created_at;
end;
$$;

alter table public.cart_items enable row level security;

revoke all on public.cart_items from public, anon, authenticated;
grant select on public.cart_items to authenticated;

drop policy if exists "cart_items_insert_own" on public.cart_items;
drop policy if exists "cart_items_update_own" on public.cart_items;
drop policy if exists "cart_items_delete_own" on public.cart_items;

drop policy if exists "cart_items_select_own" on public.cart_items;
create policy "cart_items_select_own"
  on public.cart_items
  for select
  to authenticated
  using (user_id = auth.uid());

revoke all on function public.validate_cart_item_stock() from public, anon, authenticated;
revoke all on function public.upsert_cart_item(uuid, integer) from public, anon, authenticated;
revoke all on function public.remove_cart_item(uuid) from public, anon, authenticated;
revoke all on function public.initiate_order_from_cart() from public, anon, authenticated;

grant execute on function public.upsert_cart_item(uuid, integer) to authenticated;
grant execute on function public.remove_cart_item(uuid) to authenticated;
grant execute on function public.initiate_order_from_cart() to authenticated;
