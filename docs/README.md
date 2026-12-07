# Mapa de Documentación — Mr. Patitas (`docs/`)

[← Volver al README principal](../README.md)

Índice central de guías técnicas, arquitectura, despliegue, diccionario de datos, motor de búsqueda, trazabilidad y colaboración del equipo.

## 1. Guías principales de entrega

| Documento | Propósito |
| :--- | :--- |
| [`USER_GUIDE.md`](./USER_GUIDE.md) | Cómo usar Mr. Patitas: navegación, búsqueda, filtros, detalle, registro/login, carrito e inicio de pedido. |
| [`DEVELOPER_GUIDE.md`](./DEVELOPER_GUIDE.md) | Arquitectura del código, comandos, edición del catálogo, pruebas y depuración. |
| [`SEARCH_ENGINE.md`](./SEARCH_ENGINE.md) | Motor híbrido de 6 componentes, campos indexados, flujo, complejidad Big O y resultados reales de benchmark. |
| [`DATA_DICTIONARY.md`](./DATA_DICTIONARY.md) | Diccionario de los 20 SKU, origen, normalización, supuestos (`COP`, `VIENESTAR`, `proposed_name`) y estado de `PRODUCTOS.xlsx`. |
| [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) | Configuración paso a paso de Supabase (migraciones, seed, RLS, Auth, SMTP, cuotas Free y respaldos). |
| [`RENDER_DEPLOY.md`](./RENDER_DEPLOY.md) | Despliegue de Render Static Site desde GitHub, variables públicas, `render.yaml`, dominio y cuotas Free. |
| [`TEAM_HANDOFF.md`](./TEAM_HANDOFF.md) | Distribución sugerida por módulo para 5 integrantes, flujo de ramas, PRs y checklist de cierre. |

## 2. Subcarpetas especializadas

| Carpeta / Archivo | Contenido |
| :--- | :--- |
| [`architecture/README.md`](./architecture/README.md) | ADR-001 (Supabase vs. Fastify) y 7 diagramas UML PlantUML editables en `architecture/uml/`. |
| [`deployment/README.md`](./deployment/README.md) | Resumen de despliegue, control de costos y enlaces a guías de Supabase y Render. |
| [`requirements/traceability.md`](./requirements/traceability.md) | Matriz completa `RF01–RF13`, `RNF01–RNF07`, `CP01–CP12` y decisiones abiertas TSPi. |
| [`implementation/IMPLEMENTATION_LOG.md`](./implementation/IMPLEMENTATION_LOG.md) | Registro auditable de inspección, implementación y resultados reales de pruebas. |
| [`team/README.md`](./team/README.md) | Reglas de colaboración Git, commits, revisión de PR y protección de privacidad (PII). |
| [`fuentes/`](./fuentes/) | Documentos académicos originales (intactos) y `CATALOGO_PRODUCTOS_NORMALIZADO.json`. |
| [`prompts/`](./prompts/) | Guías técnicas de referencia (intactas). |
| [`documentacion/`](./documentacion/) y [`arquitectura/`](./arquitectura/) | Referencias históricas de la iteración estática anterior. |

## 3. Otros READMEs por módulo

- [`README.md`](../README.md) (raíz)
- [`frontend/README.md`](../frontend/README.md)
- [`supabase/README.md`](../supabase/README.md)
- [`tests/README.md`](../tests/README.md)
- [`scripts/README.md`](../scripts/README.md)
