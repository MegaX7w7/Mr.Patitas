# Supabase — Base de Datos, Auth, RLS y Seed (`supabase/`)

[← Volver al README principal](../README.md)

Esta carpeta contiene toda la infraestructura reproducible de base de datos de **Mr. Patitas** sobre **Supabase (PostgreSQL + Auth + Data API + RPC)**.

## 1. Archivos incluidos

| Archivo | Propósito |
| :--- | :--- |
| [`config.toml`](./config.toml) | Configuración local de Supabase CLI (puertos, auth local, seed automático). |
| [`migrations/20261206000001_initial_schema.sql`](./migrations/20261206000001_initial_schema.sql) | Migración inicial base: tablas (`products`, `profiles`, `cart_items`, `orders`, `order_items`), índices B-tree/GIN, triggers, políticas RLS iniciales y RPCs base (`upsert_cart_item`, `initiate_order_from_cart`, `search_products_server`). |
| [`migrations/20261206000002_cart_checkout_security_hardening.sql`](./migrations/20261206000002_cart_checkout_security_hardening.sql) | Migración incremental de seguridad carrito/checkout (**aplicada manualmente en Supabase remoto vía SQL Editor**; este archivo es su representación versionada): `validate_cart_item_stock()`, `upsert_cart_item()`, `remove_cart_item()`, `initiate_order_from_cart()` con `search_path = ''`, `pg_advisory_xact_lock` por usuario, `FOR UPDATE OF c, p`, revocación de escrituras directas sobre `cart_items` (`SELECT` solo `authenticated`) y permisos RPC exclusivos para `authenticated`. |
| [`migrations/20261206000003_profiles_and_trigger_hardening.sql`](./migrations/20261206000003_profiles_and_trigger_hardening.sql) | Migración incremental de cierre de auditoría (H-03 y H-04): endurece `handle_new_user()` (`search_path = ''`, recorte a 120 caracteres), restringe `UPDATE` en `profiles` únicamente a `full_name` (`created_at` e `id` no modificables) y revoca `EXECUTE` sobre las funciones trigger (`handle_new_user`, `set_updated_at`, `update_product_search_vector`) a `public`/`anon`/`authenticated`, sin tocar los 20 productos ni filas existentes. |
| [`seed.sql`](./seed.sql) | Carga inicial idempotente (`ON CONFLICT (sku) DO NOTHING`) de los 20 productos `SKU001`–`SKU020`. |
| [`tests/rls_security.sql`](./tests/rls_security.sql) | Pruebas SQL en transacción `ROLLBACK` sobre productos temporales aislados (`SKU999001`–`SKU999003`, sin depender de `SKU001`–`SKU020`) para validar permisos RPC/tablas/columnas, aislamiento entre usuarios, bloqueo de escritura directa sobre `cart_items`, funciones RPC y rollback completo ante fallos. |

## 2. Tablas, restricciones e índices

- **`public.products`**: `id` (UUID), `sku` único (`^SKU[0-9]{3,}$`), `display_name` + `name_is_proposed`, `category` + `category_source` (conserva `VIENESTAR`), `species` (`DOG`, `CAT`, `BOTH`, `UNSPECIFIED`), `source_characteristics`, `normalized_characteristics`, `materials[]`, `attributes[]`, `tags[]`, `price_cop >= 0` (entero, sin floats), `stock >= 0`, `search_vector` (`tsvector`).
  - Índices B-tree: `sku`, `price_cop`, `(category, is_active)`, `species`, `stock`.
  - Índices GIN: `search_vector`, `materials`.
- **`public.profiles`**: `id` FK a `auth.users(id)` con trigger automático `on_auth_user_created`.
- **`public.cart_items`**: `unique (user_id, product_id)`, `check (quantity > 0)` y trigger `validate_cart_item_stock` en PostgreSQL.
- **`public.orders` y `public.order_items`**: registro básico transaccional al iniciar pedido (`RF03` / `RN08`), sin pagos, envíos ni impuestos.

## 3. Seguridad (RLS y claves)

- **RLS habilitado en las 5 tablas**, con `REVOKE ALL` explícito sobre `public`/`anon`/`authenticated` y permisos mínimos por tabla y función.
- `products`: lectura pública (`anon`, `authenticated`) solo donde `is_active = true`; ninguna política ni `GRANT` de escritura para clientes.
- `profiles`: cada usuario solo lee su fila (`id = auth.uid()`) y únicamente puede actualizar `full_name` (`GRANT UPDATE (full_name)`, sin acceso a alterar `id` ni `created_at`). Alta automática vía `handle_new_user()` (`SECURITY DEFINER`, `search_path = ''`, `EXECUTE` revocado a `public`/`anon`/`authenticated`).
- `cart_items`: **escritura directa (`INSERT`, `UPDATE`, `DELETE`) revocada** para `public`, `anon` y `authenticated`; solo `SELECT` habilitado para `authenticated` bajo política RLS `user_id = auth.uid()`. Toda mutación pasa exclusivamente por los RPC `SECURITY DEFINER` (`set search_path = ''`) con `pg_advisory_xact_lock` por usuario: `upsert_cart_item(uuid, integer)`, `remove_cart_item(uuid)` e `initiate_order_from_cart()`.
- `orders` / `order_items`: lectura propia por `auth.uid()`; escritura exclusiva vía RPC `initiate_order_from_cart()` (`authenticated`, sin acceso para `anon`) con `pg_advisory_xact_lock` por usuario y bloqueo `FOR UPDATE OF c, p` ordenado por `c.product_id`.
- **Matriz de permisos RPC verificada en Supabase remoto:** `anon_order = false`, `authenticated_order = true`, `anon_upsert = false`, `authenticated_upsert = true`, `anon_remove = false`, `authenticated_remove = true`.
- `search_products_server(...)`: función `SECURITY INVOKER` ejecutable por `anon` y `authenticated` para búsqueda SQL paginada respaldada por `GIN (search_vector)` y `B-tree (price_cop)`.
- **Claves:** el frontend usa únicamente `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (o clave legacy `anon` si el proyecto la entrega). **Nunca** exponer `service_role`.

## 4. Cómo aplicar en Supabase Dashboard (sin CLI) e historial de migraciones

1. Crear proyecto en [supabase.com](https://supabase.com) (Plan Free).
2. Abrir **SQL Editor** → ejecutar `supabase/migrations/20261206000001_initial_schema.sql`.
3. Abrir una nueva consulta en **SQL Editor** → ejecutar `supabase/migrations/20261206000002_cart_checkout_security_hardening.sql` *(en el proyecto remoto actual esta migración ya fue aplicada manualmente y sus permisos RPC verificados).*
4. Abrir una nueva consulta en **SQL Editor** → ejecutar `supabase/migrations/20261206000003_profiles_and_trigger_hardening.sql` *(cierre de auditoría H-03 y H-04; no afecta los 20 productos ni filas existentes).*
5. Abrir una nueva consulta en **SQL Editor** → ejecutar `supabase/seed.sql`.
6. Verificar `select count(*) from public.products;` → debe devolver `20`.
7. Ejecutar `supabase/tests/rls_security.sql` (usa productos temporales `SKU999001`–`SKU999003` dentro de `BEGIN ... ROLLBACK`, no modifica `SKU001`–`SKU020` ni deja datos residuales).
8. En **Authentication → URL Configuration**, registrar `http://localhost:5173` y la URL real de Render (`https://<tu-sitio>.onrender.com`).

> **Mejoras futuras documentadas (fuera de esta entrega):** acotar longitud/offset en `search_products_server`, restringir columnas en `trg_products_search_vector` y aplicar `search_path = ''` a `update_product_search_vector` tras verificar el esquema de `unaccent`, añadir `CHECK (subtotal_cop = unit_price_cop * quantity)` e índice `idx_cart_items_product_id`.

> **Advertencia sobre CLI (`db push` / `db reset`):** Las migraciones ejecutadas manualmente desde SQL Editor no se registran automáticamente en `supabase_migrations.schema_migrations`. Antes de usar `supabase db push` contra el proyecto remoto, inspeccionar el historial real y sincronizarlo explícitamente (por ejemplo con `supabase migration list` / `supabase migration repair --status applied`). Nunca ejecutar `supabase db reset` sobre el proyecto remoto.

## 5. Estrategia de seed y reset en desarrollo

- `seed.sql` usa `ON CONFLICT (sku) DO NOTHING` para no sobrescribir ajustes manuales de precios/stock ya aprobados en la base de datos.
- En desarrollo local con Supabase CLI: `supabase db reset` recrea el esquema desde `migrations/` y aplica `seed.sql` limpiamente.
- **Backups en Plan Free (verificado 2026-12-06):** Supabase Free no incluye backups automáticos ni PITR; exportar respaldos periódicos con `pg_dump` o desde el dashboard y versionar siempre migraciones y seeds en Git.

Ver guía paso a paso completa en [`docs/SUPABASE_SETUP.md`](../docs/SUPABASE_SETUP.md).
