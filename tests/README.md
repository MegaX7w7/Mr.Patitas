# Pruebas y Benchmarks (`tests/`)

[← Volver al README principal](../README.md)

Esta carpeta organiza las pruebas unitarias, de aceptación del catálogo, la especificación E2E y el benchmark reproducible de Mr. Patitas.

## 1. Estructura

| Ruta | Tipo | Herramienta | Estado |
| :--- | :--- | :--- | :--- |
| [`unit/normalize.test.ts`](./unit/normalize.test.ts) | Unitarias locales (normalización español, `ñ`, SKU) | Vitest | Ejecutado localmente |
| [`unit/searchEngine.test.ts`](./unit/searchEngine.test.ts) | Unitarias locales (los 6 componentes del motor) | Vitest | Ejecutado localmente |
| [`unit/catalogAcceptance.test.ts`](./unit/catalogAcceptance.test.ts) | Aceptación local (20 SKU reales, filtros, contrato `search_products_server`) | Vitest | Ejecutado localmente |
| [`unit/cartService.test.ts`](./unit/cartService.test.ts) | Unitarias locales (contrato RPC `upsert_cart_item`, `remove_cart_item`, `initiate_order_from_cart`, `SELECT` RLS, errores y aislamiento offline) | Vitest | Ejecutado localmente |
| [`../supabase/tests/rls_security.sql`](../supabase/tests/rls_security.sql) | Integración SQL transaccional (matriz de permisos RPC/tablas, escenarios 1–11 y rollback completo escenario 14 en `ROLLBACK`) | PostgreSQL / Supabase SQL Editor | Requiere ejecución manual en Supabase |
| [`integration/supabaseCartSecurity.mjs`](./integration/supabaseCartSecurity.mjs) | Integración y concurrencia real multi-sesión (escenarios 1–14, incluyendo modificaciones concurrentes del mismo usuario y dos pedidos concurrentes sobre stock limitado) | Node.js + Supabase remoto | Requiere credenciales y cuentas de prueba en Supabase |
| [`benchmark/searchBenchmark.ts`](./benchmark/searchBenchmark.ts) | Benchmark (20, 1k, 10k, 100k productos sintéticos) | Node.js | Ejecutado localmente |
| [`e2e/mr_patitas.spec.ts`](./e2e/mr_patitas.spec.ts) | Especificación E2E (8 flujos) | Playwright | Pendiente de Supabase online + Playwright |

## 2. Comandos de ejecución

Desde la raíz del repositorio:

```powershell
# Ejecutar toda la suite unitaria y de aceptación del catálogo
npm --prefix frontend run test

# Ejecutar verificación de tipos y lint
npm --prefix frontend run typecheck
npm --prefix frontend run lint

# Ejecutar benchmark reproducible (20, 1.000, 10.000 y 100.000 productos)
npm --prefix frontend run benchmark

# Pruebas reales de integración y concurrencia contra Supabase remoto (ejecución manual opt-in)
# Definir SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, TEST_USER_A_EMAIL, TEST_USER_A_PASSWORD,
# TEST_USER_B_EMAIL, TEST_USER_B_PASSWORD y opcionalmente RUN_REMOTE_CHECKOUT_TESTS=true
node tests/integration/supabaseCartSecurity.mjs
```

## 3. Regla de evidencias

Nunca se declaran pruebas como aprobadas sin haberlas ejecutado. Los resultados reales medidos de cada ejecución se documentan en [`docs/implementation/IMPLEMENTATION_LOG.md`](../docs/implementation/IMPLEMENTATION_LOG.md).
