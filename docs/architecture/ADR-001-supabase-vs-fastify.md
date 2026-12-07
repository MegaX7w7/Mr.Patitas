# ADR-001: Uso de Supabase (PostgreSQL + Auth + Data API + RPC) frente a Servidor Fastify Independiente

[← Volver a Arquitectura](./README.md)

- **Estado:** Adoptada — 2026-12-06
- **Contexto:** Los prompts arquitectónicos previos planteaban un backend dedicado en Node.js + Fastify + ORM (Prisma/Drizzle) frente a PostgreSQL. Para desplegar el proyecto académico a costo \$0 en **Render Static Site**, mantener un servicio API separado en Render Free Web Service introduce suspensión automática por inactividad (*cold starts*), administración manual de sesiones/cookies/CORS/CSRF y duplicación de infraestructura para un equipo de cinco estudiantes.

## Decisión

Adoptar **Supabase** como plataforma Backend-as-a-Service (BaaS):

- **PostgreSQL administrado** como única fuente de verdad (tablas, constraints `CHECK`/`UNIQUE`, índices B-tree y GIN).
- **Supabase Auth** para registro, inicio/cierre de sesión y tokens JWT seguros (sin almacenar contraseñas manualmente).
- **Data API (PostgREST)** protegida obligatoriamente por **Row Level Security (RLS)** en todas las tablas.
- **Funciones RPC SQL (`upsert_cart_item`, `remove_cart_item`, `initiate_order_from_cart`, `search_products_server`)** y triggers PostgreSQL para reglas transaccionales de stock, prevención de carreras por usuario (`pg_advisory_xact_lock`) y prevención de sobreventa concurrente (`FOR UPDATE OF c, p`). Tras la migración incremental de seguridad (`20261206000002_cart_checkout_security_hardening.sql`, aplicada manualmente en Supabase remoto y versionada en el repositorio), todas las escrituras del carrito pasan exclusivamente por funciones `SECURITY DEFINER` con `search_path = ''` ejecutables solo por `authenticated`, quedando revocadas las operaciones directas `INSERT`/`UPDATE`/`DELETE` sobre `public.cart_items` (`SELECT` conservado bajo RLS).
- **Frontend React/Vite** desplegado como **Render Static Site** usando únicamente `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (jamás `service_role`).

## Consecuencias

### Positivas

1. **Costo \$0 real sin suspensión de API en Render:** al evitar Render Free Web Service, el frontend se sirve desde CDN estático sin *cold starts*.
2. **Menor complejidad operativa para 5 estudiantes:** toda la seguridad de datos reside en migraciones SQL versionadas (`supabase/migrations/`) con RLS auditable y reproducible.
3. **Integridad transaccional directa en PostgreSQL:** la validación de stock, las modificaciones/retiros del carrito y el inicio de pedido ejecutan `pg_advisory_xact_lock` por usuario y bloqueo `FOR UPDATE OF c, p` directamente dentro de la base de datos sin exponer escrituras directas sobre `cart_items`, `orders`, `order_items` ni `products` al cliente.

### Trade-offs y limitaciones

1. **Dependencia de cuotas gratuitas de Supabase:** límite de 500 MB de BD, 50.000 MAU, 2 proyectos activos, pausa tras 7 días de inactividad, sin backups automáticos y SMTP integrado limitado a 2 correos/hora solo para miembros del equipo (ver [`docs/SUPABASE_SETUP.md`](../SUPABASE_SETUP.md)).
2. **Lógica con secretos privados futuros:** si en el futuro se requiriera integrar pasarela de pago o correo externo con claves privadas, se usaría una **Supabase Edge Function** (o servicio server-side dedicado), nunca el cliente React.
3. **Si la asignatura exigiera Fastify obligatoriamente:** los servicios de cliente (`frontend/src/services/catalogService.ts`, `authService.ts`, `cartService.ts`) están aislados detrás de interfaces limpias, por lo que podría acoplarse un adaptador HTTP hacia `backend/` (carpeta reservada) sin reescribir el motor de búsqueda ni la interfaz React, asumiendo el costo operativo de alojar ese servidor aparte.
