# Guía de Configuración de Supabase — Mr. Patitas

[← Volver al README principal](../README.md) · [Despliegue](./deployment/README.md) · [Supabase README](../supabase/README.md)

> **Estado:** Proyecto remoto en configuración activa — la migración incremental de seguridad del carrito y checkout (`20261206000002_cart_checkout_security_hardening.sql`) ya fue aplicada manualmente en Supabase remoto mediante SQL Editor con permisos RPC verificados (`anon_order=false`, `authenticated_order=true`, `anon_upsert=false`, `authenticated_upsert=true`, `anon_remove=false`, `authenticated_remove=true`); el archivo en `supabase/migrations/` es su representación versionada en el repositorio.

## 1. Crear el proyecto en Supabase

1. Inicia sesión en [supabase.com](https://supabase.com) y haz clic en **New project**.
2. Nombre sugerido: `mr-patitas`.
3. Genera una contraseña segura para la base de datos (guárdala en un gestor seguro, **nunca** en Git).
4. Selecciona la región más cercana (por ejemplo `us-east-1` o `sa-east-1`) y plan **Free (\$0/mes)**.

## 2. Ejecutar migraciones, endurecimiento incremental y seed idempotente

1. En el Dashboard de tu proyecto, abre **SQL Editor → New query**.
2. Ejecuta [`supabase/migrations/20261206000001_initial_schema.sql`](../supabase/migrations/20261206000001_initial_schema.sql) (esquema inicial base).
3. En una nueva consulta, ejecuta [`supabase/migrations/20261206000002_cart_checkout_security_hardening.sql`](../supabase/migrations/20261206000002_cart_checkout_security_hardening.sql) *(en el proyecto remoto actual ya fue aplicada manualmente por SQL Editor; no volver a ejecutarla).*
4. En una nueva consulta, ejecuta [`supabase/migrations/20261206000003_profiles_and_trigger_hardening.sql`](../supabase/migrations/20261206000003_profiles_and_trigger_hardening.sql) (endurecimiento de `handle_new_user()`, restricción de `UPDATE` en `profiles` solo a `full_name` y revocación de `EXECUTE` en funciones trigger; no afecta los 20 productos ni filas existentes).
5. En otra consulta, pega [`supabase/seed.sql`](../supabase/seed.sql) y pulsa **Run** (si aún no se cargaron los 20 SKU).
6. Verifica el catálogo ejecutando:

   ```sql
   select category, count(*) from public.products where is_active = true group by category order by category;
   ```

   Resultado esperado: `ALIMENTO: 4`, `BIENESTAR: 5`, `DESCANSO: 6`, `JUGUETES: 5` (total `20`).
7. *(Verificación de seguridad RLS y rollback)* Ejecuta [`supabase/tests/rls_security.sql`](../supabase/tests/rls_security.sql) en SQL Editor; usa productos temporales aislados (`SKU999001`–`SKU999003`) dentro de `BEGIN ... ROLLBACK`, no depende del stock de `SKU001`–`SKU020` y no deja datos residuales.
8. *(Advertencia de historial CLI)* Como las migraciones fueron ejecutadas manualmente vía SQL Editor, no ejecutes `supabase db push` ni `supabase db reset` contra el proyecto remoto sin comprobar antes la tabla `supabase_migrations.schema_migrations` y marcar las versiones ya aplicadas con `supabase migration repair --status applied`.

## 3. Obtener URL y clave pública (API Keys)

1. Ve a **Project Settings → API Keys** (o **API**).
2. Copia:
   - **Project URL** → asignar a `VITE_SUPABASE_URL`.
   - **Publishable key** (`sb_publishable_...`) o **anon public key** (si tu proyecto usa claves legacy) → asignar a `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. **ADVERTENCIA CRÍTICA:** **jamás** copies `service_role` / `secret key` en `frontend/.env`, React, HTML ni en las variables de Render Static Site.

## 4. Configurar Supabase Auth y URLs permitidas

1. Ve a **Authentication → URL Configuration**:
   - **Site URL:** `https://<tu-sitio>.onrender.com` (o `http://localhost:5173` durante pruebas iniciales).
   - **Redirect URLs:** añadir `http://localhost:5173`, `http://localhost:4173` y `https://<tu-sitio>.onrender.com/**`.
2. En **Authentication → Providers → Email**, confirma que **Email** esté habilitado.

### Advertencia sobre confirmación de correo y SMTP gratuito (verificado 2026-12-06)

- El **SMTP integrado de Supabase Free** tiene límite de **2 correos por hora** y **solo entrega a direcciones de miembros de tu organización en Supabase**; correos externos fallan con *Email address not authorized*.
- **Opciones claras para el proyecto académico:**
  - **Opción A (demo académica controlada):** desactivar temporalmente *Confirm email* en **Authentication → Providers → Email** para que el docente pueda registrarse e iniciar sesión inmediatamente sin correos externos (documentar que **no es configuración productiva**).
  - **Opción B (envío real de correos):** configurar un **Custom SMTP** externo (ej. Resend, AWS SES o SendGrid) en **Project Settings → Authentication → SMTP Settings** (límite inicial seguro de 30 correos/hora, ajustable) y revisar el plan/cuota del proveedor SMTP elegido.

## 5. Cuotas gratuitas, pausado y backups (verificado 2026-12-06)

- **Almacenamiento BD:** 500 MB por proyecto activo.
- **Usuarios activos mensuales (MAU):** 50.000/mes.
- **File Storage:** 1 GB · **Egress:** 5 GB estándar (+ 5 GB cached).
- **Proyectos activos simultáneos:** máximo 2 en plan Free.
- **Pausa automática:** tras **7 días de inactividad** el proyecto se pausa automáticamente (se restaura desde el Dashboard sin perder datos).
- **Backups:** el plan Free **no incluye backups automáticos ni PITR**. Exportar copias manuales desde el Dashboard o `pg_dump` y mantener migraciones y seed en Git.

## 6. Limpieza / eliminación de proyecto de prueba

Si creas un proyecto temporal para pruebas, puedes eliminarlo en **Project Settings → General → Delete project** confirmando el nombre del proyecto.
