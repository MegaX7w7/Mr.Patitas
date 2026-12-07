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
#variable_conflict use_column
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

  insert into public.orders as o (user_id, status, total_cop, item_count)
  values (v_user_id, 'INITIATED', v_total_cop, v_item_count)
  returning o.id, o.created_at into v_order_id, v_created_at;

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

  delete from public.cart_items c
   where c.user_id = v_user_id;

  return query
  select
    v_order_id as order_id,
    v_total_cop as total_cop,
    v_item_count as item_count,
    'INITIATED'::text as status,
    v_created_at as created_at;
end;
$$;
