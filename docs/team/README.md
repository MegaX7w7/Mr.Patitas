# Colaboración, Ramas y Flujo de Equipo (`docs/team/`)

[← Volver al README principal](../../README.md) · [Mapa de documentación](../README.md)

Guía operativa para el equipo de cinco integrantes trabajando sobre el repositorio de **Mr. Patitas**. Ver distribución detallada por módulos en [`docs/TEAM_HANDOFF.md`](../TEAM_HANDOFF.md).

## 1. Estrategia de ramas

- **`main`:** rama estable y fuente de auto-despliegue de Render Static Site. No hacer commits directos a `main` una vez configurado el trabajo colaborativo.
- **`feature/<modulo>-<tarea>`:** rama corta por funcionalidad o corrección (ej.: `feature/search-synonyms`, `feature/supabase-rls-tests`, `feature/ui-cart-feedback`).
- No se crea rama `develop` fija salvo que el equipo acuerde necesitarla explícitamente.

## 2. Convenciones de commits

Formato corto y descriptivo:

- `feat(search): mejorar desempate en RankingEngine`
- `fix(cart): validar stock antes de incrementar cantidad`
- `docs(supabase): actualizar pasos de Redirect URLs`
- `test(catalog): agregar prueba de consulta acero inoxidable`

## 3. Pull Requests y Definition of Done (DoD)

Antes de fusionar un PR a `main`:

1. Describir qué requisito (`RF`/`RNF`/`CP`) cubre y adjuntar capturas si cambia la UI.
2. Ejecutar localmente:
   - `npm --prefix frontend run typecheck`
   - `npm --prefix frontend run lint`
   - `npm --prefix frontend run test`
   - `npm --prefix frontend run build`
3. Revisión por al menos **un compañero distinto al autor**.
4. Confirmar que **no se suben** `.env`, `service_role`, `node_modules/`, `frontend/dist/` ni datos personales sensibles (correos/teléfonos personales del documento TSPi).

## 4. Política de `entrega/` en Git

Actualmente `entrega/` (`MrPatitas.html`, `iniciar_mr_patitas.bat`, `LEEME.txt`) se mantiene versionada en Git (~609 KB) para facilitar revisiones rápidas offline de la docente. Si el equipo decide más adelante distribuir `entrega/` solo como *Release Asset* de GitHub, deberá añadir `entrega/MrPatitas.html` a `.gitignore` y documentarlo en `scripts/README.md`.
