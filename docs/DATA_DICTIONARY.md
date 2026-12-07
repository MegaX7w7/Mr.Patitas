# Diccionario de Datos — Mr. Patitas

[← Volver al README principal](../README.md) · [Mapa de documentación](./README.md)

## 1. Estado de la fuente primaria (`PRODUCTOS.xlsx`)

- **Ubicación:** [`docs/fuentes/PRODUCTOS.xlsx`](./fuentes/PRODUCTOS.xlsx) (`Hoja1`, rango `A1:E84`, bloque de 4–5 filas por SKU).
- **Estado actual:** verificado y reconciliado celda a celda (`2026-12-06`) contra [`CATALOGO_PRODUCTOS_NORMALIZADO.json`](./fuentes/CATALOGO_PRODUCTOS_NORMALIZADO.json) (`source_excel_verified: true`), `supabase/seed.sql` y `frontend/src/data/catalogProducts.ts` (**20/20 SKU sin discrepancias** en SKU, categoría fuente, características literales, precio y stock).
- **Erratas literales preservadas de la hoja original y normalizadas en búsqueda:** `VIENESTAR` (`SKU002`, `SKU005`, `SKU007`, `SKU009`, `SKU015`), `PROTEIN` (`SKU001`), `GYM` (`SKU002`), `ANTIDESLISALANTE` (`SKU007`), `ENTIRRASGUÑOS` (`SKU010`), `COMEDOR` (`SKU015`), `CUCHO` y `PARAP` (`SKU017`). Todos los literales originales se conservan intactos en `category_source` y `source_characteristics`.

## 2. Reglas de integridad y normalización aplicadas

| Regla | Decisión | Etiqueta |
| :--- | :--- | :--- |
| Nombres comerciales | La hoja fuente no posee columna de nombre comercial; se almacena `display_name` con `name_is_proposed = true`. | Propuesto |
| Moneda | Los valores con separador de miles se almacenan como enteros en `price_cop` con `currency_is_assumed = true`. | Asumido (COP) |
| Categoría `VIENESTAR` | Se normaliza a `BIENESTAR` en `category` y se conserva el literal `VIENESTAR` en `category_source` (5 SKU: `SKU002`, `SKU005`, `SKU007`, `SKU009`, `SKU015`). | Normalizado |
| Especie no declarada | Si la descripción no declara especie, se registra `UNSPECIFIED` y `species_evidence = ''`. | Documentado |
| Imágenes | No hay imágenes incrustadas en Excel; se usan ilustraciones SVG locales neutras con `image_is_illustrative = true`. | Propuesto |

## 3. Esquema de tablas en PostgreSQL (Supabase)

### Tabla `public.products`

| Campo | Tipo SQL | Restricción | Origen / Nota |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PK`, default `gen_random_uuid()` | Generado por PostgreSQL |
| `sku` | `text` | `UNIQUE`, `CHECK (sku ~ '^SKU[0-9]{3,}$')` | Fuente Excel (`SKU001`–`SKU020`) |
| `display_name` | `text` | `NOT NULL`, no vacío | Etiqueta visible propuesta (`proposed_name`) |
| `name_is_proposed` | `boolean` | `NOT NULL`, default `true` | Marca si el nombre requiere validación |
| `category` | `text` | `NOT NULL` | Normalizada (`ALIMENTO`, `BIENESTAR`, `JUGUETES`, `DESCANSO`) |
| `category_source` | `text` | `NOT NULL` | Literal fuente (conserva `VIENESTAR`) |
| `species` | `product_species` | `DOG`, `CAT`, `BOTH`, `UNSPECIFIED` | Derivado solo de evidencia textual |
| `species_evidence` | `text` | `NOT NULL`, default `''` | Fragmento literal que sustenta la especie |
| `source_characteristics` | `text` | `NOT NULL` | Texto fuente preservado |
| `normalized_characteristics` | `text` | `NOT NULL` | Descripción normalizada para búsqueda/UI |
| `materials` | `text[]` | `GIN index`, default `'{}'` | Materiales verificables (`fique`, `caucho`, `acero inoxidable`, etc.) |
| `attributes` | `text[]` | default `'{}'` | Atributos verificables (`dos niveles`, `500 g`, `memory foam`, etc.) |
| `tags` | `text[]` | default `'{}'` | Etiquetas derivadas solo de campos presentes |
| `price_cop` | `integer` | `CHECK (price_cop >= 0)`, `B-tree` | Entero sin decimales (`5000`–`175000`) |
| `currency_code` | `text` | default `'COP'` | Moneda asumida pendiente de confirmación |
| `currency_is_assumed` | `boolean` | default `true` | Bandera explícita del supuesto de moneda |
| `stock` | `integer` | `CHECK (stock >= 0)`, `B-tree` | Existencias disponibles (`12`–`200` iniciales) |
| `image_key` / `image_alt` | `text` | `NOT NULL` | Recurso SVG local y texto alternativo descriptivo (`RNF03`) |
| `image_is_illustrative` | `boolean` | default `true` | Señala que no es fotografía comercial real |
| `is_active` | `boolean` | default `true` | Control de visibilidad pública en RLS |
| `search_vector` | `tsvector` | `GIN index` + trigger `spanish/unaccent` | Índice full-text server-side para escalado |

### Tablas complementarias

- **`public.profiles`:** `id` (`uuid PK FK -> auth.users`), `full_name`, `created_at`, `updated_at`.
- **`public.cart_items`:** `id` (`uuid PK`), `user_id` (`FK -> auth.users`), `product_id` (`FK -> products`), `quantity` (`integer CHECK > 0`), `UNIQUE (user_id, product_id)` + trigger de stock.
- **`public.orders` / `public.order_items`:** orden básica iniciada (`status = 'INITIATED'`), `total_cop`, `item_count` y snapshots inmutables (`sku_snapshot`, `name_snapshot`, `unit_price_cop`, `quantity`, `subtotal_cop`).

## 4. Resumen cuantitativo del catálogo (`SKU001`–`SKU020`)

- **Total de productos:** `20` SKU únicos sin pérdida de ceros.
- **Distribución por categoría:** `ALIMENTO` (4), `BIENESTAR` (5), `JUGUETES` (5), `DESCANSO` (6).
- **Rango de precios (COP supuesto):** mínimo `5.000` (`SKU020`) — máximo `175.000` (`SKU005`).
- **Distribución por especie:** `DOG` (6), `CAT` (3), `BOTH` (5), `UNSPECIFIED` (6).
