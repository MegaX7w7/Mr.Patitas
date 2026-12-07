# Scripts de Windows y Empaquetado (`scripts/` y `entrega/`)

[← Volver al README principal](../README.md)

Esta carpeta agrupa utilidades de consola Windows (`cmd.exe`) para el equipo de desarrollo, separadas del lanzador portable para el usuario final.

| Script | Entorno | Qué hace |
| :--- | :--- | :--- |
| [`scripts/ejecutar_pruebas.bat`](./ejecutar_pruebas.bat) | PC del desarrollador (requiere Node.js y npm) | Ejecuta `typecheck`, `lint`, `test` (Vitest) y `build` online contra `frontend/`. |
| [`scripts/empaquetar_offline.bat`](./empaquetar_offline.bat) | PC del desarrollador (requiere Node.js y npm) | Ejecuta `npm --prefix frontend run build:offline` para regenerar `entrega/MrPatitas.html`. |
| [`entrega/iniciar_mr_patitas.bat`](../entrega/iniciar_mr_patitas.bat) | PC de la profesora (**NO requiere Node.js ni npm**) | Verifica la existencia de `%~dp0MrPatitas.html` y lo abre en el navegador con `start "" "%HTML_FILE%"`. |

## Separación importante

- **`entrega/iniciar_mr_patitas.bat`** jamás invoca `node`, `npm`, `vite` ni instala dependencias.
- **`frontend/dist/`** corresponde al build web online estándar para **Render Static Site** (`npm run build`).
- **`entrega/MrPatitas.html`** corresponde exclusivamente al modo demostración offline (`npm run build:offline`).
