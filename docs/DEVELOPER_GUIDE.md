# Guía del Desarrollador — Mr. Patitas

[← Volver al README principal](../README.md) · [Mapa de documentación](./README.md)

## 1. Requisitos previos

- **Node.js** (verificado con `v26.13.1`) y **npm** (`11.20.0`).
- **Git** y **Visual Studio Code**.
- Cuenta gratuita en **Supabase** y **Render** solo cuando se vaya a desplegar la versión online.

## 2. Puesta en marcha local

```powershell
# 1. Instalar dependencias de forma reproducible
npm --prefix frontend ci

# 2. Configurar variables públicas locales (opcional para desarrollo offline/respaldo)
Copy-Item frontend\.env.example frontend\.env
# Editar frontend\.env con VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY

# 3. Levantar entorno de desarrollo (http://localhost:5173)
npm --prefix frontend run dev
```

## 3. Comandos de calidad y compilación

```powershell
npm --prefix frontend run typecheck      # tsc -b (strict)
npm --prefix frontend run lint           # eslint .
npm --prefix frontend run test           # Vitest (25 pruebas unitarias y de aceptación)
npm --prefix frontend run benchmark      # Benchmark reproducible (20, 1k, 10k, 100k)
npm --prefix frontend run build          # Build web online optimizado en frontend/dist/
npm --prefix frontend run build:offline  # Build HTML único en entrega/MrPatitas.html
```

## 4. Arquitectura de módulos clave

- **`frontend/src/search/`:** motor híbrido puro sin dependencia de React ni Supabase. Recibe `Product[]` mediante `SearchService.loadCatalog()` y reconstruye `ProductHashTable`, `InvertedIndex` y `Trie` de forma segura vía `IndexManager`.
- **`frontend/src/services/`:** encapsula todas las llamadas a `@supabase/supabase-js` (`catalogService.ts`, `authService.ts`, `cartService.ts`). Si falla una actualización remota del catálogo, se conserva el último snapshot válido sin corromper los índices.
- **`frontend/src/index.css`:** centraliza colores (`@theme`) y tipografía del sistema.
- **`supabase/migrations/` y `supabase/seed.sql`:** fuente única de verdad del esquema SQL, RLS y semilla idempotente.

## 5. Depuración común

- **Aviso «Variables de entorno faltantes» en local:** falta crear `frontend/.env` a partir de `frontend/.env.example` o reiniciar `npm run dev` después de editarlo.
- **Error de RLS al usar el carrito:** confirmar que el usuario tiene sesión activa en Supabase Auth y que se ejecutó completa la migración `20261206000001_initial_schema.sql`.
- **La tabla `products` devuelve 0 filas:** ejecutar `supabase/seed.sql` en el SQL Editor de Supabase.
