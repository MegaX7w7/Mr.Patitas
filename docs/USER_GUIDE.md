# Guía de Usuario — Mr. Patitas

[← Volver al README principal](../README.md) · [Mapa de documentación](./README.md)

Guía práctica para navegar, buscar, filtrar, consultar productos, autenticarse y usar el carrito en **Mr. Patitas**.

## 1. Dos formas de abrir Mr. Patitas

- **Versión Web Online (Render + Supabase):** abra la URL HTTPS publicada (`https://<tu-sitio>.onrender.com`). Incluye todas las funciones: catálogo en PostgreSQL, búsqueda híbrida, registro/login, carrito persistente e inicio transaccional de pedido.
- **Demostración Offline (Windows):** copie la carpeta `entrega/` y haga doble clic en `entrega/iniciar_mr_patitas.bat`. Permite explorar los 20 productos, el buscador de 6 componentes, filtros y recomendaciones sin Internet; el login y el carrito están reservados para la versión online.

## 2. Buscar y filtrar productos

1. **Barra de búsqueda:** escriba un SKU exacto (ej. `SKU009`), una palabra clave (`rascador`), un material (`fique`, `acero inoxidable`, `caucho`, `memory foam`), un atributo (`500 g`, `antirrasguños`) o una frase (`perros raza pequeña`).
2. **Sugerencias de texto (Trie):** mientras escribe, aparece un panel desplegable separado de las tarjetas con hasta 5 sugerencias. Puede moverse con las flechas `↑` / `↓`, confirmar con `Enter` o cerrar con `Esc`.
3. **Filtros combinables:**
   - **Categoría:** seleccione una o varias (`ALIMENTO`, `BIENESTAR`, `JUGUETES`, `DESCANSO`).
   - **Especie:** `Perro` y `Gato` incluyen automáticamente los artículos marcados como `Perros y gatos` (`BOTH`).
   - **Materiales:** filtre por materiales verificables (`fique`, `caucho`, `acero inoxidable`, etc.).
   - **Rango de precio (COP supuesto)** y **Solo con stock disponible**.
   - **Combinación de palabras:** por defecto aplica intersección `AND` con respaldo `OR`; puede cambiarlo a solo `AND` o `OR`.
4. Use **Restablecer filtros** para volver a ver los 20 SKU completos.

## 3. Ver detalle y productos relacionados

- Haga clic en la imagen, el título o el botón **Ver detalle** de cualquier tarjeta para abrir la ficha completa (SKU, nombre propuesto, texto fuente, categoría, especie, materiales, precio y existencias).
- Debajo del detalle se muestra el bloque independiente **Productos relacionados** generado por `RecommendationEngine` (productos similares o complementarios).

## 4. Registro, inicio de sesión y carrito (versión web online)

1. Pulse **Iniciar sesión** en la barra superior para ingresar o crear una cuenta con correo y contraseña (gestionado por Supabase Auth).
2. Una vez autenticado, puede pulsar **Agregar** en una tarjeta o elegir una cantidad exacta en el detalle del producto. El sistema valida en servidor que la cantidad sea entera positiva y no supere el stock disponible.
3. Abra el panel **Carrito** para modificar cantidades, retirar productos y ver subtotales y total acumulado en tiempo real.
4. Pulse **Iniciar pedido** para confirmar la disponibilidad y registrar el pedido básico en PostgreSQL (descontando stock de forma atómica). *Este alcance académico no incluye pagos, envíos, impuestos ni descuentos.*
