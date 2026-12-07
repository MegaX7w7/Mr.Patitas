# Guía de Despliegue en Render Static Site — Mr. Patitas

[← Volver al README principal](../README.md) · [Despliegue](./deployment/README.md)

> **Estado:** Pendiente de conexión manual en Render — el código, `render.yaml` y el build `frontend/dist/` están listos para publicar desde GitHub.

## 1. Por qué Static Site y NO Web Service

- El frontend React + Vite compila a archivos estáticos HTML/CSS/JS y consume Supabase directamente con RLS.
- **Render Static Site** (plan Hobby/Free) se sirve desde CDN sin apagarse por inactividad, evitando la suspensión y latencia de arranque (*cold start*) de los *Free Web Services*.

## 2. Pasos de despliegue en Render Dashboard

### Opción A — Usando el Blueprint `render.yaml` (recomendado)

1. Sube tus cambios a `main` en GitHub (`https://github.com/MegaX7w7/Mr.Patitas.git`) cuando autorices el push.
2. En [dashboard.render.com](https://dashboard.render.com), haz clic en **New + → Blueprint**.
3. Conecta el repositorio `Mr.Patitas` y selecciona la rama `main`.
4. Render leerá [`render.yaml`](../render.yaml) automáticamente y te pedirá completar únicamente las dos variables públicas marcadas con `sync: false`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Haz clic en **Apply** y espera a que el build termine (`dist` publicado).

### Opción B — Configuración manual de Static Site

1. Haz clic en **New + → Static Site** y selecciona tu repositorio de GitHub.
2. Configura exactamente estos valores:

| Campo en Render | Valor exacto |
| :--- | :--- |
| **Name** | `mr-patitas-web` |
| **Branch** | `main` |
| **Root Directory** | `frontend` |
| **Build Command** | `npm ci && npm run build` |
| **Publish Directory** | `dist` |
| **Auto-Deploy** | `Yes` |

3. En **Environment Variables** agrega:
   - `VITE_SUPABASE_URL` = `https://<tu-proyecto>.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = `<tu-clave-publishable-o-anon>`
   - `VITE_SEARCH_MEMORY_THRESHOLD` = `1000`
   - *(Nunca incluir `service_role`.)*
4. En **Redirects/Rewrites** añade una regla SPA:
   - **Source:** `/*` · **Destination:** `/index.html` · **Action:** `Rewrite`.

## 3. Verificación post-despliegue (QA manual)

1. Abrir la URL HTTPS asignada (`https://mr-patitas-web.onrender.com` o la asignada por Render).
2. Confirmar que carga el catálogo con los **20 SKU** desde Supabase (sin el aviso de fallback local).
3. Actualizar la **Site URL** y **Redirect URLs** en Supabase Auth con la URL real de Render.
4. Probar búsquedas (`SKU009`, `rascador`, `fique`, `acero inoxidable`), filtros, detalle, registro/login, carrito e inicio de pedido.

## 4. Límites gratuitos y dominio personalizado (verificado 2026-12-06)

- **Hosting Static Site (Hobby / Free):** \$0/mes, subdominio gratuito `*.onrender.com`, certificados **TLS administrados gratuitos** y redirección automática HTTP → HTTPS.
- **Cuotas del workspace Hobby:** **5 GB/mes de ancho de banda** y **500 minutos de build/mes** (excedentes tienen cobro si se habilita facturación).
- **Dominio propio:** Render permite asociar hasta 2 dominios personalizados en el plan Hobby con TLS incluido, **pero comprar/registrar un dominio propio requiere pago a un registrador externo** (no es gratuito).

## 5. Solución rápida de errores

- **`npm ci` falla en Render:** confirmar que `frontend/package-lock.json` está actualizado y versionado en Git.
- **Aviso de variables faltantes en producción:** las variables `VITE_*` se inyectan en tiempo de build; tras agregarlas o cambiarlas en Render es necesario ejecutar **Manual Deploy → Clear build cache & deploy**.
- **Error de redirección al confirmar login:** añadir la URL exacta `https://<tu-sitio>.onrender.com/**` en Supabase **Authentication → URL Configuration**.
