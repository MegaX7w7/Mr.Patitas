# Despliegue y Control de Costos (`docs/deployment/`)

[← Volver al README principal](../../README.md) · [Mapa de documentación](../README.md)

Mr. Patitas se despliega con costo **\$0** para entorno académico combinando **Supabase Free** (PostgreSQL + Auth + Data API + RLS + RPC) y **Render Static Site** (Hobby/Free).

## Guías paso a paso

1. **[Guía de configuración de Supabase](../SUPABASE_SETUP.md)** — Creación del proyecto, migración SQL, seed idempotente de 20 SKU, verificación RLS, Auth, Redirect URLs y SMTP.
2. **[Guía de despliegue en Render](../RENDER_DEPLOY.md)** — Conexión con GitHub, configuración `rootDir=frontend`, `npm ci && npm run build`, `publish=dist`, Blueprint `render.yaml`, variables públicas y dominio.

## Resumen de límites oficiales gratuitos (fecha de consulta: 2026-12-06)

| Servicio | Plan | Límites y condiciones verificadas | Riesgo a tener en cuenta |
| :--- | :--- | :--- | :--- |
| **Supabase** | Free (\$0/mes) | 500 MB de BD por proyecto; 50.000 MAU/mes; 1 GB de File Storage; 5 GB de egress estándar (+ 5 GB cached); máximo **2 proyectos activos**; **pausa automática tras 7 días de inactividad**; **sin backups automáticos ni PITR**. | Si el proyecto pasa 7 días sin tráfico se pausa (se reactiva desde el Dashboard). Hacer exportaciones manuales periódicas. |
| **Supabase Auth SMTP integrado** | Incluido en Free | Máximo **2 correos por hora** y **solo a miembros de la organización/equipo** en Supabase. | **No sirve para registro abierto por correo de terceros** sin configurar SMTP propio (ej. Resend/SES) o desactivar confirmación de correo explícitamente en entorno demo. |
| **Render Static Site** | Hobby / Free (\$0/mes) | 5 GB de ancho de banda mensual y 500 minutos de build/mes a nivel workspace; subdominio gratuito `*.onrender.com`; TLS administrado automático y redirección HTTPS; hasta 2 dominios personalizados por workspace. | A diferencia de Render Free Web Service, los **Static Sites no se suspenden por inactividad**. Registrar un dominio propio tiene costo con un registrador externo (no es gratis). |

> **Nota:** La creación del proyecto en Supabase y el despliegue en Render se realizan desde las cuentas del equipo siguiendo las guías enlazadas.
