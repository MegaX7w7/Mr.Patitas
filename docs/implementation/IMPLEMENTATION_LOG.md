# Registro de Implementación — Mr. Patitas

**Fecha:** 2026-12-06
**Rama local:** `main`

---

## 1. Resumen de base y reconciliación de datos

- **Repositorio:** frontend en React 19 + TypeScript (`strict`) + Vite 6 + Tailwind CSS v4.
- **Reconciliación primaria (`PRODUCTOS.xlsx`):** el archivo original [`docs/fuentes/PRODUCTOS.xlsx`](../fuentes/PRODUCTOS.xlsx) (`Hoja1`, rango `A1:E84`) fue verificado celda a celda contra [`CATALOGO_PRODUCTOS_NORMALIZADO.json`](../fuentes/CATALOGO_PRODUCTOS_NORMALIZADO.json) (`source_excel_verified: true`), `supabase/seed.sql` y `frontend/src/data/catalogProducts.ts` con **0 discrepancias en los 20 SKU (`SKU001`–`SKU020`)** en código, categoría fuente, características literales, precio y stock.
- **Erratas reales del Excel normalizadas en búsqueda (`normalize.ts`):** `VIENESTAR`, `PROTEIN`, `GYM`, `ANTIDESLISALANTE`, `ENTIRRASGUÑOS`, `COMEDOR`, `CUCHO`, `PARAP` y unidad `6MM`. Todos los literales originales se conservan sin alterar en `category_source` y `source_characteristics`.
- **Cuotas gratuitas verificadas (2026-12-06):** Supabase Free (500 MB BD, 50k MAU, 1 GB Storage, 5 GB egress, 2 proyectos activos, pausa tras 7 días, sin backups automáticos, SMTP integrado 2 correos/hora solo miembros) y Render Hobby Static Site (5 GB ancho de banda/mes, 500 min build/mes, TLS incluido, `*.onrender.com`, dominio propio requiere pago a registrador).

---

## 2. Optimización del motor de búsqueda y seguridad carrito/checkout

- **Optimización en `10.000` productos:** al separar `vocabTokenIndex` (excluyendo SKUs únicos de la expansión por prefijo) en `InvertedIndex.ts` y pre-resolver los postings una sola vez por token (`resolveTokenPostings`) en `RankingEngine.ts`, la mediana bajó de `465 ms` a **`6,23 ms`** (**19,0×** más rápido que el escaneo lineal de `118,01 ms`).
- **Contrato SQL server-side (`search_products_server`):** implementado en `supabase/migrations/20261206000001_initial_schema.sql` (`SECURITY INVOKER`) y conectado en `frontend/src/services/catalogService.ts` (`buildServerSearchParams` + `searchProductsOnServer`) y `frontend/src/App.tsx` cuando `totalCatalogCount > VITE_SEARCH_MEMORY_THRESHOLD`.
- **Migración incremental de seguridad carrito/checkout (`20261206000002_cart_checkout_security_hardening.sql`):**
  - **Estado remoto:** aplicada manualmente en el proyecto Supabase remoto mediante SQL Editor por el propietario del proyecto, con permisos RPC verificados: `anon_order = false`, `authenticated_order = true`, `anon_upsert = false`, `authenticated_upsert = true`, `anon_remove = false`, `authenticated_remove = true`.
  - **Sincronización versionada:** creada como nueva migración incremental en [`supabase/migrations/20261206000002_cart_checkout_security_hardening.sql`](../../supabase/migrations/20261206000002_cart_checkout_security_hardening.sql) sin alterar la migración inicial (`20261206000001_initial_schema.sql`). Incluye `validate_cart_item_stock()`, `upsert_cart_item()`, `remove_cart_item()`, `initiate_order_from_cart()`, `set search_path = ''` con referencias calificadas por esquema, `pg_advisory_xact_lock` por usuario, `FOR UPDATE OF c, p`, revocación de `INSERT`/`UPDATE`/`DELETE` directos sobre `public.cart_items` (`SELECT` conservado para `authenticated` bajo RLS) y permisos RPC exclusivos para `authenticated`.
  - **Historial de migraciones:** como las migraciones fueron ejecutadas manualmente por SQL Editor (sin Supabase CLI local), no se debe ejecutar `supabase db push` ni `supabase db reset` sin inspeccionar y reconciliar primero `supabase_migrations.schema_migrations`.
- **Adaptación del frontend a RPC exclusivos (`cartService.ts`):** se eliminó el único `DELETE` directo restante sobre `public.cart_items`; todas las escrituras del carrito usan `upsert_cart_item(p_product_id, p_quantity)`, `remove_cart_item(p_product_id)` e `initiate_order_from_cart()`, conservando `SELECT` vía RLS y manejo estructurado de errores (`42501`, `P0001`, `P0002`, `22023`) con recarga de catálogo tras fallos de stock/disponibilidad.
- **Cierre de auditoría de seguridad (`20261206000003_profiles_and_trigger_hardening.sql`):** migración incremental preparada para aplicar manualmente en SQL Editor sin alterar `000001`, `000002`, los 20 SKU ni registros existentes. Corrige H-03 (`handle_new_user()` con `search_path = ''`, recorte a 120 caracteres y revocación de `EXECUTE` a `public`/`anon`/`authenticated` en funciones trigger) y H-04 (`GRANT UPDATE (full_name)` en `public.profiles` bloqueando edición de `id` y `created_at`). Los hallazgos H-05, H-06 (revisión de `search_path` con `unaccent`) y H-07 quedan documentados como mejoras futuras fuera de esta entrega.
- **Pruebas RLS aisladas (`supabase/tests/rls_security.sql`):** actualizadas para ejecutarse sobre productos temporales `SKU999001`, `SKU999002` y `SKU999003` (inactivo) dentro de `BEGIN ... ROLLBACK`, sin depender del stock de `SKU001`–`SKU020` ni de `pgcrypto`, cubriendo permisos de `PUBLIC`/`anon`/`authenticated`, aislamiento multiusuario, bloqueo de escrituras directas, RPCs y rollback completo.

- **Aislamiento de secretos y modo offline:** se eliminó una cadena residual detectada en `frontend/.env.example`, se verificó que `frontend/.env` está excluido por `.gitignore`, y se configuró `envPrefix: '__OFFLINE_DISABLED__'` en `frontend/vite.config.ts` para `--mode offline` garantizando que `entrega/MrPatitas.html` jamás incruste variables `.env` ni simule autenticación, carrito o base de datos.

---

## 3. Resultados de verificaciones locales y estado remoto

| Verificación | Comando / Artefacto | Resultado | Estado |
| :--- | :--- | :--- | :--- |
| Reconciliación 4 vías (20 SKU) | `PRODUCTOS.xlsx` ↔ JSON ↔ `seed.sql` ↔ `catalogProducts.ts` | 20/20 SKU idénticos, **0 discrepancias** | Aprobado (local) |
| TypeScript (`strict`) | `npm --prefix frontend run typecheck` | `tsc -b` — 0 errores | Aprobado (local) |
| ESLint | `npm --prefix frontend run lint` | `eslint .` — 0 errores, 0 advertencias | Aprobado (local) |
| Pruebas unitarias y contrato RPC | `npm --prefix frontend run test` | Vitest: **4 suites / 33 pruebas aprobadas** (`564 ms`, incluye `cartService.test.ts`) | Aprobado (local) |
| Sintaxis suite remota concurrencia | `node --check tests/integration/supabaseCartSecurity.mjs` | Sintaxis válida (no ejecutado contra remoto) | Verificado (local) |
| Benchmark (20–100k) | `npm --prefix frontend run benchmark` | `20`: 1,3× · `1k`: 17,6× · `10k`: 19,0× · `100k`: 15,8× | Aprobado (local) |
| Build offline (BAT) | `npm --prefix frontend run build:offline` | `entrega/MrPatitas.html` (`613,99 kB` / `168,81 kB` gzip); 20 tarjetas, 20 SVG embebidos, 0 URLs/claves `.env`, sin login ni carrito simulado | Aprobado (local) |
| Build online (Render) | `npm --prefix frontend run build` | `frontend/dist/` (`react`, `supabase`, `index`), 0 warnings, 0 claves administrativas | Aprobado (local) |
| Documentación y UML | 9 READMEs + 7 diagramas `.puml` | 9/9 READMEs enlazados, 0 enlaces rotos, 0 advertencias Markdown, 7/7 UML alineados | Aprobado (local) |
| Permisos RPC en Supabase remoto | Verificación manual del propietario en SQL Editor | `anon_* = false`, `authenticated_* = true` para `order`, `upsert` y `remove` | Verificado (remoto) |
| Migración 000003 y pruebas RLS aisladas | `20261206000003_profiles_and_trigger_hardening.sql` / `supabase/tests/rls_security.sql` | Preparados para ejecución manual en SQL Editor (`SKU999001`–`SKU999003` en `ROLLBACK`) | Pendiente (remoto) |
| Pruebas concurrencia multi-sesión (escenarios 1–14) | `tests/integration/supabaseCartSecurity.mjs` | Script listo para ejecutar con 2 usuarios reales contra Supabase remoto | Pendiente (remoto) |
| Despliegue Render + Playwright E2E | `render.yaml` / `tests/e2e/mr_patitas.spec.ts` | Pendiente de publicación en GitHub/Render e instalación de Playwright | Pendiente (remoto) |
