# Matriz de Trazabilidad y Decisiones Abiertas TSPi

[← Volver al README principal](../../README.md) · [Mapa de documentación](../README.md)

Fuente primaria de requisitos: [`docs/fuentes/EntregaMrPatitas.docx`](../fuentes/EntregaMrPatitas.docx). Se conservan los textos y códigos originales (`RF01–RF13`, `RNF01–RNF07` y `CP01–CP12`).

---

## 1. Requisitos funcionales (`RF01–RF13`)

| ID | Requisito fuente | Módulo | Componente / Archivo / Tabla / RPC | Prueba | Estado | Evidencia |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **RF01** | El cliente debe poder registrarse para crear una cuenta. | Auth | `AuthModal.tsx`, `authService.ts`, Supabase Auth, `public.profiles` | `CP01`, `E2E-06` | Implementado (pendiente QA Supabase) | Compilación limpia (`tsc/eslint`); pendiente prueba en instancia Supabase |
| **RF02** | El sistema debe permitir iniciar y cerrar sesión. | Auth | `Header.tsx`, `AuthModal.tsx`, `authService.ts`, Supabase Auth | `CP02`, `E2E-06` | Implementado (pendiente QA Supabase) | Compilación limpia; pendiente prueba en instancia Supabase |
| **RF03** | Solo un cliente autenticado puede iniciar el proceso de pedido. | Auth / Carrito | `CartDrawer.tsx`, `cartService.ts`, RPC `initiate_order_from_cart()` + migración `20261206000002` | `CP03`, `cartService.test.ts`, `rls_security.sql`, `supabaseCartSecurity.mjs`, `E2E-06` | Implementado (permisos RPC verificados en remoto; pendiente QA funcional) | Control en UI + `auth.uid()`, `anon_order=false` / `authenticated_order=true` verificados en Supabase remoto, `search_path = ''`, `pg_advisory_xact_lock` y `FOR UPDATE OF c, p` |
| **RF04** | El cliente debe poder buscar artículos por nombre. | Motor de búsqueda | `SearchBar.tsx`, `SearchService.ts`, `ProductHashTable`, `InvertedIndex`, `Trie`, `RankingEngine`, RPC `search_products_server` | `CP04`, `catalogAcceptance.test.ts`, `searchEngine.test.ts` | Validado | 33/33 pruebas Vitest aprobadas (SKU, texto, erratas Excel y contrato `buildServerSearchParams`) |
| **RF05** | El cliente debe poder filtrar productos por características definidas. | Motor de búsqueda | `FilterPanel.tsx`, `CategoryStrip.tsx`, `InvertedIndex`, `SetOperations` (AND/OR), rango precio | `CP05`, `catalogAcceptance.test.ts` | Validado | Pruebas Vitest de categoría `DESCANSO`, materiales (`MDF`, `guata`, `14 cm`, `fique`), especie, precio y stock aprobadas |
| **RF06** | El catálogo debe mostrar al menos 20 artículos. | Catálogo | `PRODUCTOS.xlsx`, `CATALOGO_PRODUCTOS_NORMALIZADO.json`, `supabase/seed.sql`, `catalogProducts.ts`, `ProductCatalog.tsx` | `CP06`, `catalogAcceptance.test.ts` | Validado localmente | 20/20 SKU (`SKU001`–`SKU020`) reconciliados celda a celda contra `PRODUCTOS.xlsx` y renderizados |
| **RF07** | Cada artículo debe mostrar imagen, nombre, características, precio y stock. | Catálogo | `ProductCard.tsx`, `assets/images/`, `public.products` | `CP06`, `CP07` | Validado | Ilustraciones SVG locales + SKU + nombre propuesto + atributos + precio + stock |
| **RF08** | Al seleccionar la imagen o detalle se debe ampliar la descripción del producto. | Catálogo | `ProductDetailModal.tsx`, `RecommendationEngine.ts` | `CP07`, `E2E-05` | Implementado | Modal accesible con descripción ampliada, texto fuente y productos relacionados |
| **RF09** | El cliente debe seleccionar un artículo e indicar la cantidad. | Compra / Carrito | `ProductDetailModal.tsx`, `cartService.ts` (`validateRequestedQuantity`, RPC `upsert_cart_item`) | `CP08`, `catalogAcceptance.test.ts`, `cartService.test.ts` | Validado en lógica (pendiente QA funcional remoto) | Validación de entero > 0 y contrato RPC `upsert_cart_item` aprobados en Vitest; permisos `authenticated_upsert=true` verificados en Supabase remoto |
| **RF10** | El sistema debe validar que la cantidad solicitada no supere el stock. | Inventario / Carrito | `cartService.ts`, migración `20261206000002` (`validate_cart_item_stock`, `upsert_cart_item`, `initiate_order_from_cart`) | `CP09`, `cartService.test.ts`, `rls_security.sql`, `supabaseCartSecurity.mjs` | Validado en lógica (migración aplicada en remoto; pendiente prueba funcional/concurrencia) | Validación unitaria y manejo de errores `P0001`/`P0002`/`42501` aprobados; trigger y RPC con `search_path = ''`, `pg_advisory_xact_lock` y `FOR UPDATE OF c, p` aplicados en remoto |
| **RF11** | El carrito debe mostrar artículos, cantidades, precios y subtotales. | Carrito | `CartDrawer.tsx`, `cartService.ts` (`fetchUserCart` vía `SELECT` RLS), `public.cart_items` (`UNIQUE(user_id, product_id)`) | `CP10`, `cartService.test.ts`, `E2E-07` | Validado en lógica (pendiente QA remoto) | Lectura exclusiva por `SELECT` RLS probada en Vitest + subtotales calculados desde `products.price_cop` |
| **RF12** | El carrito debe calcular y actualizar el total de los artículos. | Carrito | `CartDrawer.tsx`, `computeCartTotal()`, RPC `initiate_order_from_cart()` | `CP10`, `CP11`, `catalogAcceptance.test.ts`, `cartService.test.ts` | Validado en lógica (pendiente QA remoto) | `computeCartTotal` y lectura de `total_cop` procedente de PostgreSQL probados en Vitest |
| **RF13** | El cliente debe poder modificar cantidades o retirar artículos del carrito. | Carrito | `CartDrawer.tsx`, `upsertCartQuantity` (RPC `upsert_cart_item`), `removeCartItem` (RPC `remove_cart_item`) | `CP11`, `cartService.test.ts`, `rls_security.sql`, `supabaseCartSecurity.mjs`, `E2E-07` | Validado en lógica (permisos RPC verificados en remoto; pendiente QA funcional) | Escritura directa `INSERT`/`UPDATE`/`DELETE` sobre `cart_items` revocada; retiros y cambios 100% vía RPC `authenticated` |

---

## 2. Requisitos no funcionales (`RNF01–RNF07`)

| ID | Requisito fuente | Módulo | Componente / Evidencia | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **RNF01** | La interfaz debe ser intuitiva y consistente. | Frontend | Tokens `@theme` en `index.css`, navegación por teclado en `SearchBar`, modales accesibles, estados loading/empty/error | Validado |
| **RNF02** | El catálogo debe adaptarse a dispositivos móviles y de escritorio. | Frontend | Tailwind responsive (`sm:`, `md:`, `lg:`), menú móvil y grilla adaptable | Validado |
| **RNF03** | Las imágenes deben tener calidad y texto alternativo apropiados. | Frontend | 16 ilustraciones SVG locales con `imageAlt` descriptivo por SKU | Validado |
| **RNF04** | Las búsquedas y cálculos deben responder de manera clara y oportuna. | Motor de búsqueda | Debounce 250 ms, descarte de respuestas obsoletas, índices híbridos y benchmark en `tests/benchmark/` | Validado localmente |
| **RNF05** | El código debe estar organizado y ser mantenible. | Transversal | TypeScript `strict`, ESLint sin errores, separación `search/`, `services/`, `components/`, `supabase/`, READMEs por módulo | Validado |
| **RNF06** | La autenticación debe gestionarse de forma segura si se implementa en producción. | Seguridad | Supabase Auth, RLS en las 5 tablas, migración `20261206000002` aplicada en remoto (`search_path = ''`, escritura directa en `cart_items` revocada, RPCs solo `authenticated`), migración `20261206000003` (`handle_new_user()` con `search_path = ''` y `UPDATE` en `profiles` solo sobre `full_name`), `.env` ignorado por Git y modo offline aislado | Auditoría cerrada localmente (pendiente ejecución manual de `000003` y pruebas funcionales remotas) |
| **RNF07** | Los mensajes de error y confirmación deben ser comprensibles. | Transversal | Mensajes claros en búsqueda vacía, errores de stock, aviso de env faltante, confirmación de pedido y script `.bat` | Implementado |

---

## 3. Casos de prueba originales (`CP01–CP12`)

| ID | Caso fuente | Estado | Notas / Evidencia |
| :--- | :--- | :--- | :--- |
| **CP01** | Registro de cliente con datos válidos. | Pendiente (Supabase) | Configurar proyecto Supabase y ejecutar flujo `AuthModal`. |
| **CP02** | Inicio de sesión con credenciales válidas. | Pendiente (Supabase) | Pendiente de instancia Supabase activa. |
| **CP03** | Intento de pedido sin iniciar sesión. | Implementado (pendiente E2E) | Bloqueado en `CartDrawer` y cubierto en `supabase/tests/rls_security.sql`. |
| **CP04** | Búsqueda básica por nombre completo o parcial. | Validado | Cubierto por `tests/unit/catalogAcceptance.test.ts` (33/33 pruebas Vitest aprobadas, incluidas erratas del Excel). |
| **CP05** | Búsqueda avanzada combinando filtros. | Validado | Cubierto por `tests/unit/catalogAcceptance.test.ts` (AND/OR, `DESCANSO`, materiales reales del Excel, rango precio, stock). |
| **CP06** | Revisión del catálogo (≥ 20 artículos). | Validado localmente | 20/20 SKU (`SKU001`–`SKU020`) reconciliados contra `PRODUCTOS.xlsx`, verificados en Vitest y renderizados en el paquete offline; validar online tras seed. |
| **CP07** | Clic en imagen o detalle del producto. | Implementado (pendiente E2E) | `ProductDetailModal` y bloque `RecommendationEngine` implementados. |
| **CP08** | Selección de artículo y cantidad válida. | Validado en lógica (pendiente Supabase) | `validateRequestedQuantity` probado; persistencia requiere Supabase. |
| **CP09** | Solicitud de cantidad superior al stock. | Validado en lógica (pendiente Supabase) | Rechazado en `validateRequestedQuantity` y en trigger/RPC PostgreSQL. |
| **CP10** | Revisión del carrito. | Validado en lógica (pendiente Supabase) | `computeCartTotal` probado; vista `CartDrawer` pendiente de prueba en vivo. |
| **CP11** | Cambio de cantidad o retiro de artículo. | Validado en lógica (pendiente QA remoto) | `upsertCartQuantity` (`upsert_cart_item`) y `removeCartItem` (`remove_cart_item`) probados en `cartService.test.ts`; permisos RPC verificados en remoto. |
| **CP12** | Visualización en móvil y escritorio. | Validado | Comprobado sobre HTML compilado en escritorio y móvil. |

---

## 4. Decisiones abiertas TSPi (pendientes del equipo/docente)

1. **Supuestos del catálogo conciliado:** `docs/fuentes/PRODUCTOS.xlsx` ya fue reconciliado celda a celda (20/20 SKU sin discrepancias); queda pendiente confirmar formalmente con el equipo/docente la moneda asumida (`COP`) y los nombres comerciales propuestos (`proposed_name`).
2. **Integrantes y roles TSPi:** reconciliar el acta del 01/11/2026 ("4 integrantes") frente a la portada y el *TSPi Workbook* (5 integrantes) y confirmar titularidad de `Development Manager` vs. `Planning Manager`.
3. **Planificación y horas TSPi:** completar la fila faltante de 9 h en capturas de `Form TASK` (38 filas / 295 h visibles vs. 39 tareas / 304 h), corregir desfases `Plan Date`/`Plan Week` y mantener actualizados `Time Log` y `Defect Log`.
4. **Reestimación del motor de búsqueda:** ajustar en el seguimiento TSPi las 10 h inicialmente previstas en `Form TASK` para el módulo de búsqueda.
5. **Confirmación de correo en Supabase Free:** decidir entre desactivar confirmación de email en la demo académica o configurar un proveedor SMTP propio.
