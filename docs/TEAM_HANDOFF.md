# Guía de Distribución y Entrega del Equipo (`TEAM_HANDOFF`)

[← Volver al README principal](../README.md) · [Equipo](./team/README.md)

Distribución sugerida de frentes de trabajo por módulo para un equipo de **cinco integrantes** (la asignación nominal se define en reunión TSPi).

## 1. Frentes de trabajo sugeridos (5 módulos)

| Frente | Responsabilidad principal | Carpetas clave | Entregables a cuidar |
| :--- | :--- | :--- | :--- |
| **Frente 1 — Motor de búsqueda y algoritmos** | Mantener y afinar los 6 componentes, normalización, ranking, pruebas y benchmarks. | `frontend/src/search/`, `tests/unit/`, `tests/benchmark/` | Cobertura de consultas obligatorias, pruebas unitarias verdes y reporte medido de benchmarks. |
| **Frente 2 — Interfaz UX y accesibilidad** | Mantener diseño responsive, teclado, ARIA, tarjetas, modal de detalle y filtros. | `frontend/src/components/`, `frontend/src/index.css`, `frontend/src/assets/images/` | Compatibilidad móvil/escritorio (`CP12`), estados loading/empty/error y textos `alt` reales. |
| **Frente 3 — Datos y Supabase (SQL + RLS)** | Aplicar migraciones/seed sobre Supabase, ejecutar pruebas RLS y respaldos periódicos (`PRODUCTOS.xlsx` ya reconciliado). | `supabase/`, `docs/fuentes/`, `docs/DATA_DICTIONARY.md` | 20 SKU cargados en Supabase, RLS auditado y backups manuales periódicos. |
| **Frente 4 — Autenticación, carrito y Render** | Configurar Auth/Redirect URLs, desplegar Render Static Site y probar flujo completo online. | `frontend/src/services/`, `render.yaml`, `docs/RENDER_DEPLOY.md`, `docs/SUPABASE_SETUP.md` | URL `onrender.com` operativa con login, carrito persistente y pedido transaccional. |
| **Frente 5 — Calidad, TSPi y empaquetado** | Documentación, matriz de trazabilidad, pruebas E2E, registro de defectos/horas TSPi y paquete `entrega/`. | `tests/e2e/`, `docs/requirements/`, `scripts/`, `entrega/` | Evidencias reales de `CP01–CP12`, actas TSPi actualizadas y verificación offline del `.bat`. |

## 2. Checklist de cierre antes de entregar a la docente

- [x] Copiar el archivo original `PRODUCTOS.xlsx` a `docs/fuentes/PRODUCTOS.xlsx` y validar celda a celda los 20 SKU (reconciliado el 2026-12-06 con 0 discrepancias entre Excel, JSON, `seed.sql` y frontend).
- [ ] Confirmar moneda COP y nombres visibles propuestos (`proposed_name`) con el equipo/docente.
- [ ] Crear proyecto Supabase, ejecutar `migrations/20261206000001_initial_schema.sql`, `seed.sql` y `tests/rls_security.sql`.
- [ ] Configurar `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en Render Static Site y verificar despliegue HTTPS.
- [ ] Validar `CP01–CP12` sobre la URL desplegada y registrar evidencias reales.
- [ ] Resolver las contradicciones pendientes del documento TSPi (ver `docs/requirements/traceability.md`).
- [ ] Si sigue activa la modalidad offline, regenerar `entrega/MrPatitas.html` con `scripts/empaquetar_offline.bat` y probar `entrega/iniciar_mr_patitas.bat` en una carpeta copiada con espacios.
