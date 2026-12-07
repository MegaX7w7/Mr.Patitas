begin;

do $$
declare
  v_conflict_sku text;
  v_conflict_email text;
begin
  select sku into v_conflict_sku
    from public.products
   where sku in ('SKU999001', 'SKU999002', 'SKU999003')
     and source_characteristics not like 'PRODUCTO TEMPORAL % PARA PRUEBA RLS'
   limit 1;
  if found then
    raise exception 'ABORTADO: El SKU % ya existe con datos ajenos a la prueba RLS; no se operará sobre él.', v_conflict_sku;
  end if;

  select email into v_conflict_email
    from auth.users
   where (id = '11111111-1111-1111-1111-111111111111' and COALESCE(email, '') <> 'usuario_a@test.local')
      or (id = '22222222-2222-2222-2222-222222222222' and COALESCE(email, '') <> 'usuario_b@test.local')
   limit 1;
  if found then
    raise exception 'ABORTADO: Los UUID de prueba ya pertenecen a una cuenta ajena (%).', v_conflict_email;
  end if;

  if has_function_privilege('anon', 'public.initiate_order_from_cart()', 'execute') then
    raise exception 'FALLO DE PERMISOS: anon_order debe ser false';
  end if;
  if not has_function_privilege('authenticated', 'public.initiate_order_from_cart()', 'execute') then
    raise exception 'FALLO DE PERMISOS: authenticated_order debe ser true';
  end if;
  if has_function_privilege('anon', 'public.upsert_cart_item(uuid, integer)', 'execute') then
    raise exception 'FALLO DE PERMISOS: anon_upsert debe ser false';
  end if;
  if not has_function_privilege('authenticated', 'public.upsert_cart_item(uuid, integer)', 'execute') then
    raise exception 'FALLO DE PERMISOS: authenticated_upsert debe ser true';
  end if;
  if has_function_privilege('anon', 'public.remove_cart_item(uuid)', 'execute') then
    raise exception 'FALLO DE PERMISOS: anon_remove debe ser false';
  end if;
  if not has_function_privilege('authenticated', 'public.remove_cart_item(uuid)', 'execute') then
    raise exception 'FALLO DE PERMISOS: authenticated_remove debe ser true';
  end if;
  if has_function_privilege('anon', 'public.handle_new_user()', 'execute')
     or has_function_privilege('authenticated', 'public.handle_new_user()', 'execute') then
    raise exception 'FALLO DE PERMISOS: handle_new_user no debe ser ejecutable por anon ni authenticated';
  end if;
  if has_function_privilege('anon', 'public.validate_cart_item_stock()', 'execute')
     or has_function_privilege('authenticated', 'public.validate_cart_item_stock()', 'execute') then
    raise exception 'FALLO DE PERMISOS: validate_cart_item_stock no debe ser ejecutable por anon ni authenticated';
  end if;

  if exists (
    select 1
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    cross join lateral pg_catalog.aclexplode(COALESCE(c.relacl, '{}'::aclitem[])) a
    where n.nspname = 'public'
      and c.relname in ('products', 'profiles', 'cart_items', 'orders', 'order_items')
      and a.grantee = 0
  ) then
    raise exception 'FALLO DE PERMISOS: PUBLIC (grantee=0) no debe tener privilegios sobre las tablas de public';
  end if;

  if exists (
    select 1
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    cross join lateral pg_catalog.aclexplode(
      COALESCE(p.proacl, pg_catalog.acldefault('f', p.proowner))
    ) a
    where n.nspname = 'public'
      and p.proname in (
        'initiate_order_from_cart',
        'upsert_cart_item',
        'remove_cart_item',
        'validate_cart_item_stock',
        'handle_new_user',
        'set_updated_at',
        'update_product_search_vector'
      )
      and a.grantee = 0
      and a.privilege_type = 'EXECUTE'
  ) then
    raise exception 'FALLO DE PERMISOS: PUBLIC (grantee=0) no debe tener EXECUTE sobre funciones privadas o de trigger';
  end if;

  if has_table_privilege('anon', 'public.profiles', 'select')
     or has_table_privilege('anon', 'public.cart_items', 'select')
     or has_table_privilege('anon', 'public.orders', 'select')
     or has_table_privilege('anon', 'public.order_items', 'select') then
    raise exception 'FALLO DE PERMISOS: anon no debe leer tablas privadas';
  end if;

  if not has_table_privilege('authenticated', 'public.cart_items', 'select') then
    raise exception 'FALLO DE PERMISOS: authenticated debe tener SELECT en cart_items';
  end if;
  if has_table_privilege('authenticated', 'public.cart_items', 'insert')
     or has_table_privilege('authenticated', 'public.cart_items', 'update')
     or has_table_privilege('authenticated', 'public.cart_items', 'delete') then
    raise exception 'FALLO DE PERMISOS: authenticated no debe tener escritura directa en cart_items';
  end if;

  if not has_column_privilege('authenticated', 'public.profiles', 'full_name', 'update') then
    raise exception 'FALLO DE PERMISOS: authenticated debe poder actualizar profiles.full_name';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'created_at', 'update')
     or has_column_privilege('authenticated', 'public.profiles', 'id', 'update') then
    raise exception 'FALLO DE PERMISOS: authenticated no debe poder actualizar profiles.id ni profiles.created_at';
  end if;
end $$;

insert into public.products (
  sku,
  display_name,
  name_is_proposed,
  category,
  category_source,
  species,
  species_evidence,
  source_characteristics,
  normalized_characteristics,
  materials,
  attributes,
  tags,
  price_cop,
  currency_code,
  currency_is_assumed,
  stock,
  image_key,
  image_alt,
  image_is_illustrative,
  is_active
)
values
  (
    'SKU999001',
    'Producto temporal activo 1',
    true,
    'ALIMENTO',
    'ALIMENTO',
    'DOG',
    'PERROS',
    'PRODUCTO TEMPORAL ACTIVO 1 PARA PRUEBA RLS',
    'Producto temporal activo 1 para prueba RLS.',
    array[]::text[],
    array['prueba'],
    array['prueba'],
    25000,
    'COP',
    true,
    10,
    'alimentoRazasGrandes',
    'Producto temporal de prueba 1',
    true,
    true
  ),
  (
    'SKU999002',
    'Producto temporal activo 2',
    true,
    'JUGUETES',
    'JUGUETES',
    'CAT',
    'GATOS',
    'PRODUCTO TEMPORAL ACTIVO 2 PARA PRUEBA RLS',
    'Producto temporal activo 2 para prueba RLS.',
    array[]::text[],
    array['prueba'],
    array['prueba'],
    40000,
    'COP',
    true,
    5,
    'rascadorGato',
    'Producto temporal de prueba 2',
    true,
    true
  ),
  (
    'SKU999003',
    'Producto temporal inactivo 3',
    true,
    'DESCANSO',
    'DESCANSO',
    'BOTH',
    'PERROS Y GATOS',
    'PRODUCTO TEMPORAL INACTIVO 3 PARA PRUEBA RLS',
    'Producto temporal inactivo 3 para prueba RLS.',
    array[]::text[],
    array['inactivo'],
    array['inactivo'],
    15000,
    'COP',
    true,
    10,
    'camaPerro',
    'Producto temporal de prueba 3',
    true,
    false
  )
on conflict (sku) do update
set
  price_cop = excluded.price_cop,
  stock = excluded.stock,
  is_active = excluded.is_active;

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-1111-1111-111111111111', 'usuario_a@test.local', 'authenticated', 'authenticated', '$2a$10$000000000000000000000u0000000000000000000000000000000', now(), '{"full_name":"Usuario A"}'::jsonb, now(), now()),
  ('22222222-2222-2222-2222-222222222222', 'usuario_b@test.local', 'authenticated', 'authenticated', '$2a$10$000000000000000000000u0000000000000000000000000000000', now(), '{"full_name":"Usuario B"}'::jsonb, now(), now())
on conflict (id) do nothing;

delete from public.cart_items
 where user_id in (
   '11111111-1111-1111-1111-111111111111',
   '22222222-2222-2222-2222-222222222222'
 );

set local role anon;
do $$
declare
  v_active_seen integer;
  v_inactive_seen integer;
  v_search_active integer;
  v_search_inactive integer;
  v_p1_id uuid;
  v_rejected boolean;
begin
  select count(*) into v_active_seen
    from public.products
   where sku in ('SKU999001', 'SKU999002');
  if v_active_seen <> 2 then
    raise exception 'ANON debería leer los 2 productos temporales activos, leyó: %', v_active_seen;
  end if;

  select count(*) into v_inactive_seen
    from public.products
   where sku = 'SKU999003';
  if v_inactive_seen <> 0 then
    raise exception 'FALLO RLS: ANON vio el producto inactivo SKU999003';
  end if;

  select id into v_p1_id from public.products where sku = 'SKU999001';

  select count(*) into v_search_active from public.search_products_server('SKU999001');
  if v_search_active <> 1 then
    raise exception 'ANON debería encontrar SKU999001 vía search_products_server, obtuvo: %', v_search_active;
  end if;

  select count(*) into v_search_inactive from public.search_products_server('SKU999003');
  if v_search_inactive <> 0 then
    raise exception 'FALLO RLS: search_products_server expuso SKU999003 inactivo a ANON';
  end if;

  v_rejected := false;
  begin
    insert into public.products (sku, display_name, category, category_source, source_characteristics, normalized_characteristics, price_cop, stock, image_key, image_alt)
    values ('SKU999999', 'Intruso', 'ALIMENTO', 'ALIMENTO', 'x', 'x', 1000, 1, 'x', 'x');
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo insertar en products';
  end if;

  v_rejected := false;
  begin
    perform 1 from public.profiles limit 1;
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo leer profiles';
  end if;

  v_rejected := false;
  begin
    perform 1 from public.cart_items limit 1;
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo leer cart_items';
  end if;

  v_rejected := false;
  begin
    perform 1 from public.orders limit 1;
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo leer orders';
  end if;

  v_rejected := false;
  begin
    perform 1 from public.order_items limit 1;
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo leer order_items';
  end if;

  v_rejected := false;
  begin
    insert into public.orders (user_id, status, total_cop, item_count)
    values ('11111111-1111-1111-1111-111111111111', 'INITIATED', 1000, 1);
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo insertar en orders';
  end if;

  v_rejected := false;
  begin
    perform public.upsert_cart_item(v_p1_id, 1);
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo ejecutar upsert_cart_item';
  end if;

  v_rejected := false;
  begin
    perform public.remove_cart_item(v_p1_id);
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo ejecutar remove_cart_item';
  end if;

  v_rejected := false;
  begin
    perform public.initiate_order_from_cart();
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: ANON pudo ejecutar initiate_order_from_cart';
  end if;
end $$;

reset role;
do $$
declare
  v_p3_id uuid;
begin
  select id into v_p3_id from public.products where sku = 'SKU999003';
  perform set_config('app.test_inactive_id', v_p3_id::text, true);
end $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

do $$
declare
  v_p1_id uuid;
  v_p3_id uuid := current_setting('app.test_inactive_id')::uuid;
  v_qty integer;
  v_seen integer;
  v_name text;
  v_rejected boolean;
begin
  select count(*) into v_seen from public.profiles where id = '11111111-1111-1111-1111-111111111111';
  if v_seen <> 1 then
    raise exception 'Usuario A debería ver su propio perfil creado por handle_new_user';
  end if;

  update public.profiles
     set full_name = 'Usuario A Actualizado'
   where id = '11111111-1111-1111-1111-111111111111';
  select full_name into v_name from public.profiles where id = '11111111-1111-1111-1111-111111111111';
  if v_name <> 'Usuario A Actualizado' then
    raise exception 'Usuario A debería poder actualizar su propio full_name';
  end if;

  v_rejected := false;
  begin
    update public.profiles
       set created_at = '2000-01-01T00:00:00Z'::timestamptz
     where id = '11111111-1111-1111-1111-111111111111';
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: Usuario A pudo modificar profiles.created_at';
  end if;

  v_rejected := false;
  begin
    update public.profiles
       set id = '22222222-2222-2222-2222-222222222222'
     where id = '11111111-1111-1111-1111-111111111111';
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: Usuario A pudo modificar profiles.id';
  end if;

  select count(*) into v_seen from public.products where sku = 'SKU999003';
  if v_seen <> 0 then
    raise exception 'FALLO RLS: authenticated vio el producto inactivo SKU999003';
  end if;

  select id into v_p1_id from public.products where sku = 'SKU999001';

  v_rejected := false;
  begin
    update public.products set price_cop = 1 where id = v_p1_id;
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: authenticated pudo modificar precio en products';
  end if;

  v_rejected := false;
  begin
    insert into public.cart_items (user_id, product_id, quantity)
    values ('11111111-1111-1111-1111-111111111111', v_p1_id, 1);
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: authenticated pudo insertar directamente en cart_items';
  end if;

  v_rejected := false;
  begin
    update public.cart_items set user_id = '22222222-2222-2222-2222-222222222222';
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: authenticated pudo ejecutar UPDATE directo en cart_items';
  end if;

  v_rejected := false;
  begin
    delete from public.cart_items;
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: authenticated pudo ejecutar DELETE directo en cart_items';
  end if;

  v_rejected := false;
  begin
    perform public.initiate_order_from_cart();
  exception when raise_exception then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO: Se permitió checkout con carrito vacío';
  end if;

  v_rejected := false;
  begin
    perform public.upsert_cart_item(v_p1_id, 0);
  exception when invalid_parameter_value or raise_exception then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO: Se permitió cantidad 0';
  end if;

  v_rejected := false;
  begin
    perform public.upsert_cart_item(v_p1_id, -3);
  exception when invalid_parameter_value or raise_exception then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO: Se permitió cantidad negativa';
  end if;

  v_rejected := false;
  begin
    perform public.upsert_cart_item(v_p1_id, 15);
  exception when raise_exception then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO: Se permitió cantidad superior al stock';
  end if;

  v_rejected := false;
  begin
    perform public.upsert_cart_item(v_p3_id, 1);
  exception when no_data_found or raise_exception then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO: Se permitió agregar producto inactivo al carrito';
  end if;

  perform public.upsert_cart_item(v_p1_id, 2);
  select quantity into v_qty from public.cart_items where product_id = v_p1_id;
  if v_qty <> 2 then
    raise exception 'Se esperaba cantidad 2 al agregar SKU999001, obtenida: %', v_qty;
  end if;

  perform public.upsert_cart_item(v_p1_id, 4);
  select quantity into v_qty from public.cart_items where product_id = v_p1_id;
  if v_qty <> 4 then
    raise exception 'Se esperaba cantidad 4 al actualizar SKU999001, obtenida: %', v_qty;
  end if;

  perform public.remove_cart_item(v_p1_id);
  if exists (select 1 from public.cart_items where product_id = v_p1_id) then
    raise exception 'SKU999001 debió eliminarse del carrito tras remove_cart_item';
  end if;

  perform public.upsert_cart_item(v_p1_id, 2);
end $$;

select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);

do $$
declare
  v_seen integer;
  v_updated integer;
  v_p1_id uuid;
  v_rejected boolean;
begin
  select id into v_p1_id from public.products where sku = 'SKU999001';

  select count(*) into v_seen from public.cart_items;
  if v_seen <> 0 then
    raise exception 'FALLO RLS: Usuario B vio % ítems del carrito de Usuario A', v_seen;
  end if;

  perform public.remove_cart_item(v_p1_id);

  select count(*) into v_seen from public.profiles where id = '11111111-1111-1111-1111-111111111111';
  if v_seen <> 0 then
    raise exception 'FALLO RLS: Usuario B vio el perfil de Usuario A';
  end if;

  update public.profiles
     set full_name = 'Intruso B'
   where id = '11111111-1111-1111-1111-111111111111';
  get diagnostics v_updated = row_count;
  if v_updated <> 0 then
    raise exception 'FALLO RLS: Usuario B modificó el perfil de Usuario A';
  end if;

  v_rejected := false;
  begin
    insert into public.orders (user_id, status, total_cop, item_count)
    values ('22222222-2222-2222-2222-222222222222', 'INITIATED', 1000, 1);
  exception when insufficient_privilege then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO DE SEGURIDAD: authenticated pudo insertar directamente en orders';
  end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

do $$
declare
  v_order record;
  v_remaining_stock integer;
  v_cart_before integer;
  v_cart_after integer;
  v_snapshot_price integer;
begin
  select count(*) into v_cart_before from public.cart_items;
  if v_cart_before <> 1 then
    raise exception 'FALLO RLS: Usuario B alteró o eliminó el carrito de Usuario A (ítems restantes: %)', v_cart_before;
  end if;

  select * into v_order from public.initiate_order_from_cart();
  if v_order.order_id is null
     or v_order.created_at is null
     or v_order.total_cop <> 50000
     or v_order.item_count <> 2
     or v_order.status <> 'INITIATED' then
    raise exception 'Resultado inesperado en initiate_order_from_cart: id=%, created_at=%, total=%, items=%, status=%',
      v_order.order_id, v_order.created_at, v_order.total_cop, v_order.item_count, v_order.status;
  end if;

  perform set_config('app.test_order_id', v_order.order_id::text, true);

  select unit_price_cop into v_snapshot_price from public.order_items where order_id = v_order.order_id;
  if v_snapshot_price <> 25000 then
    raise exception 'El precio snapshot en order_items debe venir de products (25000), fue: %', v_snapshot_price;
  end if;

  select stock into v_remaining_stock from public.products where sku = 'SKU999001';
  if v_remaining_stock <> 8 then
    raise exception 'El stock de SKU999001 debió bajar de 10 a 8, quedó en %', v_remaining_stock;
  end if;

  select count(*) into v_cart_after from public.cart_items;
  if v_cart_after <> 0 then
    raise exception 'El carrito debió vaciarse tras iniciar pedido';
  end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);

do $$
declare
  v_test_order_id uuid := current_setting('app.test_order_id')::uuid;
  v_orders_seen integer;
  v_items_seen integer;
begin
  select count(*) into v_orders_seen from public.orders where id = v_test_order_id;
  select count(*) into v_items_seen from public.order_items where order_id = v_test_order_id;
  if v_orders_seen <> 0 or v_items_seen <> 0 then
    raise exception 'FALLO RLS: Usuario B vio pedidos (% / %) de Usuario A', v_orders_seen, v_items_seen;
  end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

do $$
declare
  v_p1_id uuid;
  v_p2_id uuid;
begin
  select id into v_p1_id from public.products where sku = 'SKU999001';
  select id into v_p2_id from public.products where sku = 'SKU999002';

  perform public.upsert_cart_item(v_p1_id, 2);
  perform public.upsert_cart_item(v_p2_id, 4);
end $$;

reset role;
update public.products set stock = 1 where sku = 'SKU999002';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

do $$
declare
  v_orders_before integer;
  v_orders_after integer;
  v_p1_stock_after integer;
  v_cart_count_after integer;
  v_rejected boolean;
begin
  select count(*) into v_orders_before from public.orders;

  v_rejected := false;
  begin
    perform public.initiate_order_from_cart();
  exception when raise_exception then
    v_rejected := true;
  end;
  if not v_rejected then
    raise exception 'FALLO: El checkout debió fallar por stock insuficiente en SKU999002';
  end if;

  select count(*) into v_orders_after from public.orders;
  select stock into v_p1_stock_after from public.products where sku = 'SKU999001';
  select count(*) into v_cart_count_after from public.cart_items;

  if v_orders_after <> v_orders_before then
    raise exception 'FALLO ROLLBACK: Se creó una orden pese al error de stock';
  end if;
  if v_p1_stock_after <> 8 then
    raise exception 'FALLO ROLLBACK: El stock de SKU999001 se alteró parcialmente (esperado 8, actual %)', v_p1_stock_after;
  end if;
  if v_cart_count_after <> 2 then
    raise exception 'FALLO ROLLBACK: El carrito perdió ítems tras fallo de checkout (actual %)', v_cart_count_after;
  end if;
end $$;

rollback;
