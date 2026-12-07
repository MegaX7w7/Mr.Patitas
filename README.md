# Mr. Patitas — Catálogo Virtual para Perros y Gatos

Aplicación web full-stack progresiva para el proyecto académico **Mr. Patitas** (*Software en Equipo* — metodología **TSPi**, Institución Universitaria Politécnico Grancolombiano). Combina un frontend **React + TypeScript + Vite + Tailwind CSS** desplegable en **Render Static Site**, **Supabase** (PostgreSQL + Auth + Data API + RLS + RPC) como fuente única de verdad y un **motor híbrido de búsqueda de seis componentes** sobre el catálogo de **20 SKU (`SKU001`–`SKU020`)**.

---

## 1. Inicio rápido

### Desarrollo local (online conectado a Supabase)

```powershell
npm --prefix frontend ci
Copy-Item frontend\.env.example frontend\.env
# Completar VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en frontend/.env
npm --prefix frontend run dev
```

### Calidad, pruebas y compilación

```powershell
npm --prefix frontend run typecheck      # TypeScript strict
npm --prefix frontend run lint           # ESLint
npm --prefix frontend run test           # Vitest (motor de búsqueda + 20 SKU)
npm --prefix frontend run benchmark      # Benchmark (20, 1k, 10k, 100k)
npm --prefix frontend run build          # Build web online optimizado (frontend/dist/)
npm --prefix frontend run build:offline  # Paquete offline BAT (entrega/MrPatitas.html)
```

### Modo demostración offline (Windows, sin Node.js ni Internet)

Copiar la carpeta **`entrega/`** y abrir **`entrega/iniciar_mr_patitas.bat`**. Este modo incluye los 20 SKU, búsqueda híbrida, filtros, detalle y recomendaciones localmente; **no sustituye la versión web online** (login, carrito persistente e inicio de pedidos requieren Render + Supabase).

---

## 2. Arquitectura resumida

```mermaid
flowchart LR
    USER["Navegador Web"] -->|HTTPS| RENDER["Render Static Site<br/>React + TS + Tailwind<br/>Motor de búsqueda (6 comp.)"]
    RENDER -->|Auth JWT| AUTH["Supabase Auth"]
    RENDER -->|publishable key + RLS| API["Supabase Data API + RPC"]
    API --> PG[("PostgreSQL<br/>products, profiles, cart_items,<br/>orders, order_items")]

    OFFUSER["PC Windows (Demo Offline)"] -->|doble clic| BAT["entrega/iniciar_mr_patitas.bat"]
    BAT -->|file://| HTML["entrega/MrPatitas.html<br/>20 SKU embebidos (sin Auth/BD)"]
```

- **Decisión clave ([ADR-001](docs/architecture/ADR-001-supabase-vs-fastify.md)):** se adopta **Supabase** (PostgreSQL + Auth + RLS + RPC transaccionales) con **Render Static Site** en lugar de un servidor Fastify separado, logrando costo \$0 sin suspensión de API.
- **Motor de búsqueda ([`docs/SEARCH_ENGINE.md`](docs/SEARCH_ENGINE.md)):** `ProductHashTable`, `InvertedIndex`, `SetOperations`, `Trie` (sugerencias separadas de resultados), `RankingEngine` explicable y `RecommendationEngine` secundario.

---

## 3. Mapa de READMEs por módulo

| Módulo | README | Propósito |
| :--- | :--- | :--- |
| **Frontend** | [`frontend/README.md`](frontend/README.md) | Componentes React, variables `VITE_*`, scripts, build online vs. offline. |
| **Supabase / SQL** | [`supabase/README.md`](supabase/README.md) | Migración inicial, seed idempotente de 20 SKU, índices, RLS, RPC y backups. |
| **Documentación** | [`docs/README.md`](docs/README.md) | Índice completo de guías, diccionario de datos, trazabilidad y fuentes. |
| **Arquitectura y UML** | [`docs/architecture/README.md`](docs/architecture/README.md) | ADR-001 y 7 diagramas PlantUML en `docs/architecture/uml/`. |
| **Despliegue y costos** | [`docs/deployment/README.md`](docs/deployment/README.md) | Resumen de despliegue, cuotas gratuitas verificadas (2026-12-06) y riesgos. |
| **Pruebas y benchmarks** | [`tests/README.md`](tests/README.md) | Suite Vitest, pruebas SQL RLS, especificación Playwright y benchmark reproducible. |
| **Scripts Windows** | [`scripts/README.md`](scripts/README.md) | Scripts `.bat` de validación/empaquetado y lanzador offline `entrega/`. |
| **Equipo y Git** | [`docs/team/README.md`](docs/team/README.md) | Ramas, commits, Pull Requests, Definition of Done y política de privacidad. |

---

## 4. Guías clave de entrega

- [Guía de usuario](docs/USER_GUIDE.md) · [Guía del desarrollador](docs/DEVELOPER_GUIDE.md)
- [Configuración de Supabase](docs/SUPABASE_SETUP.md) · [Despliegue en Render](docs/RENDER_DEPLOY.md)
- [Motor de búsqueda](docs/SEARCH_ENGINE.md) · [Diccionario de datos (20 SKU)](docs/DATA_DICTIONARY.md)
- [Matriz de trazabilidad RF/RNF/CP](docs/requirements/traceability.md) · [Distribución del equipo](docs/TEAM_HANDOFF.md) · [Bitácora de implementación](docs/implementation/IMPLEMENTATION_LOG.md)

---

## 5. Tecnologías utilizadas

| Capa | Tecnologías | Rol en el proyecto |
| :--- | :--- | :--- |
| **Interfaz de usuario** | React 19, TypeScript (`strict`), Tailwind CSS v4 | Construcción de componentes reactivos, tipado estricto y diseño adaptable móvil/escritorio. |
| **Empaquetado y desarrollo** | Vite 6, `vite-plugin-singlefile`, Node.js / npm | Servidor de desarrollo, compilación modular para web (`frontend/dist/`) y generación del archivo único offline (`entrega/MrPatitas.html`). |
| **Backend y base de datos** | Supabase (PostgreSQL, Auth, Data API, RLS, PL/pgSQL RPC) | Almacenamiento relacional de productos, perfiles, carrito y pedidos, autenticación JWT, políticas Row Level Security y transacciones atómicas de inventario (`@supabase/supabase-js`). |
| **Motor de búsqueda** | TypeScript puro (`Map`, `Set`, `Trie`, índices invertidos) + PostgreSQL Full-Text (`GIN` / `tsvector` / `B-tree`) | Búsqueda híbrida en memoria (6 componentes) con autocompletado y delegación SQL en servidor cuando el catálogo supera el umbral configurado. |
| **Calidad y pruebas** | Vitest, ESLint (`typescript-eslint`, React Hooks), Playwright (especificación E2E), scripts SQL de seguridad | Pruebas unitarias y de aceptación del catálogo, verificación de tipos, análisis estático, benchmarks reproducibles y validación RLS/transaccional. |
| **Despliegue y documentación** | Render Static Site (`render.yaml`), Git / GitHub, PlantUML, Mermaid | Publicación HTTPS estática con reescritura SPA, control de versiones, diagramas de arquitectura y guías técnicas por módulo. |
