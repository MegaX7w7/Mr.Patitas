# Frontend — Mr. Patitas (`frontend/`)

[← Volver al README principal](../README.md)

Aplicación **React 19 + TypeScript (`strict`) + Vite 6 + Tailwind CSS v4** conectada a **Supabase** y equipada con un motor híbrido de búsqueda de seis componentes.

## 1. Estructura de carpetas

```text
frontend/
├── index.html
├── package.json
├── package-lock.json
├── .env.example                 # Plantilla pública (sin secretos)
├── eslint.config.js             # Reglas ESLint + React Hooks
├── vite.config.ts               # Build online estándar (Render) y --mode offline (BAT)
├── vitest.config.ts             # Pruebas unitarias y de aceptación
└── src/
    ├── assets/images/           # Ilustraciones SVG locales referenciales + index.ts
    ├── components/              # Header, Hero, CategoryStrip, SearchBar, FilterPanel,
    │                            # ProductCatalog, ProductCard, ProductDetailModal,
    │                            # AuthModal, CartDrawer, BrandIcon, Footer
    ├── data/                    # catalogProducts.ts (20 SKU), categories.ts, siteConfig.ts
    ├── lib/                     # env.ts, supabaseClient.ts, format.ts
    ├── search/                  # normalize.ts, ProductHashTable.ts, InvertedIndex.ts,
    │                            # SetOperations.ts, Trie.ts, RankingEngine.ts,
    │                            # RecommendationEngine.ts, IndexManager.ts, SearchService.ts
    ├── services/                # catalogService.ts, authService.ts, cartService.ts
    ├── types/product.ts         # Modelo único de dominio
    ├── index.css                # Tokens centralizados @theme (colores y tipografía)
    ├── App.tsx
    └── main.tsx
```

## 2. Variables de entorno

Copiar `.env.example` a `.env` (ignorado por Git):

- `VITE_SUPABASE_URL`: URL pública del proyecto Supabase.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: clave pública (`publishable` o legacy `anon`), protegida por RLS.
- `VITE_SEARCH_MEMORY_THRESHOLD` *(opcional, defecto `1000`)*: umbral a partir del cual `App.tsx` y `catalogService.ts` (`searchProductsOnServer`) delegan automáticamente la búsqueda al RPC SQL server-side `public.search_products_server`.

**Regla de seguridad:** jamás definir `service_role` en variables `VITE_*` ni en código cliente.

## 3. Scripts disponibles

Ejecutables desde la raíz con `npm --prefix frontend run <script>` o dentro de `frontend/`:

| Script | Comando | Propósito |
| :--- | :--- | :--- |
| `dev` | `vite` | Servidor local de desarrollo (`http://localhost:5173`). |
| `typecheck` | `tsc -b` | Verificación estricta de TypeScript. |
| `lint` | `eslint .` | Análisis estático de código y hooks de React. |
| `test` | `vitest run` | Suite unitaria de los 6 componentes y aceptación de los 20 SKU. |
| `benchmark` | `node ../scripts/run_benchmark.mjs` | Benchmark reproducible (20, 1k, 10k, 100k productos sintéticos). |
| `build` | `tsc -b && vite build` | **Build online para Render Static Site** (`frontend/dist/` con chunks separados). |
| `build:offline` | `tsc -b && vite build --mode offline` | **Build demostración offline** (`DEMO_OFFLINE=true` + `vite-plugin-singlefile` → `entrega/MrPatitas.html`). |

## 4. Diferencia entre build online y offline

- **Online (`npm run build`):** genera chunks optimizados en `frontend/dist/` (`react`, `supabase`, `index`), habilita Supabase Auth, carga `public.products`, carrito persistente con RLS e inicio transaccional de pedidos.
- **Offline (`npm run build:offline`):** inyecta `__DEMO_OFFLINE__=true`, desactiva llamadas de red/Supabase y empaqueta los 20 SKU + ilustraciones SVG en `entrega/MrPatitas.html`. Limita la experiencia a catálogo, búsqueda, filtros, detalle y recomendaciones, indicando que login y carrito requieren la versión web online.
