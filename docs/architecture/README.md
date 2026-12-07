# Arquitectura de Mr. Patitas (`docs/architecture/`)

[← Volver al README principal](../../README.md) · [Mapa de documentación](../README.md)

Esta carpeta concentra las decisiones arquitectónicas (ADR) y los diagramas UML vigentes de **Mr. Patitas**.

## 1. Arquitectura vigente

- **Web online (versión principal):** Frontend **React + TypeScript + Vite + Tailwind CSS** desplegado en **Render Static Site** conectado a **Supabase** (PostgreSQL + Auth + Data API + RLS + RPC).
- **Motor de búsqueda híbrido (6 componentes):** `ProductHashTable`, `InvertedIndex`, `SetOperations`, `Trie`, `RankingEngine`, `RecommendationEngine`, coordinados por `IndexManager` y `SearchService` en `frontend/src/search/`.
- **Paquete demostración offline (opcional):** compilación separada (`npm run build:offline` con `DEMO_OFFLINE=true` y `vite-plugin-singlefile`) hacia `entrega/MrPatitas.html` + `entrega/iniciar_mr_patitas.bat`, limitada explícitamente a catálogo, búsqueda, filtros y detalle (sin simular Auth ni base de datos).

> **Nota de auditoría:** No existe ni se adopta ninguna arquitectura basada en Astro SSR, FastAPI, SQLite, S3/MinIO, Rust o Docker.

## 2. Decisiones arquitectónicas (ADR)

- **[ADR-001: Supabase vs. Fastify](./ADR-001-supabase-vs-fastify.md)** — Justificación técnica, operativa y de costos de usar PostgreSQL + Auth + RLS + RPC en Supabase en lugar de un servidor Fastify separado.

## 3. Diagramas UML (PlantUML editables)

| Diagrama | Archivo | Qué representa |
| :--- | :--- | :--- |
| Componentes y despliegue | [`uml/01_componentes_despliegue.puml`](./uml/01_componentes_despliegue.puml) | Render Static Site, Supabase (Auth/Data API/PostgreSQL + RLS) y modo offline BAT. |
| Clases del motor de búsqueda | [`uml/02_clases_motor_busqueda.puml`](./uml/02_clases_motor_busqueda.puml) | Los 6 componentes del motor, `Product`, `IndexManager` y `SearchService`. |
| Entidad-Relación Supabase | [`uml/03_entidad_relacion_supabase.puml`](./uml/03_entidad_relacion_supabase.puml) | `auth.users`, `profiles`, `products`, `cart_items`, `orders`, `order_items`. |
| Secuencia de búsqueda | [`uml/04_secuencia_busqueda.puml`](./uml/04_secuencia_busqueda.puml) | Debounce → Trie en paralelo + Lookup SKU / InvertedIndex / SetOperations / Ranking y rama de delegación a `search_products_server`. |
| Secuencia de autenticación | [`uml/05_secuencia_auth.puml`](./uml/05_secuencia_auth.puml) | Registro, login, JWT y logout con Supabase Auth. |
| Secuencia de carrito y stock | [`uml/06_secuencia_carrito_stock.puml`](./uml/06_secuencia_carrito_stock.puml) | Lectura `SELECT` con RLS y escrituras exclusivas por RPC (`upsert_cart_item`, `remove_cart_item`, `initiate_order_from_cart` con `search_path = ''`, `pg_advisory_xact_lock` y `FOR UPDATE OF c, p`). |
| Pipelines de despliegue | [`uml/07_pipeline_render_y_offline.puml`](./uml/07_pipeline_render_y_offline.puml) | Pipeline GitHub → Render Static Site y pipeline separado de paquete offline BAT. |

## 4. Documentación histórica de la entrega anterior

Los diagramas anteriores del avance estático se conservan en [`docs/arquitectura/`](../arquitectura/) únicamente como referencia histórica.
