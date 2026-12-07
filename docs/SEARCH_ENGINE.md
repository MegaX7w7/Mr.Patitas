# Motor Híbrido de Búsqueda de Productos — Mr. Patitas

[← Volver al README principal](../README.md) · [Mapa de documentación](./README.md)

Implementación completa en [`frontend/src/search/`](../frontend/src/search/) sin dependencia directa de React ni Supabase. Diseñado para recuperar productos por **SKU, nombre propuesto, características, categoría, especie, materiales y atributos verificables**.

---

## 1. Arquitectura de seis componentes

| Componente | Archivo | Estructura interna | Responsabilidad |
| :--- | :--- | :--- | :--- |
| **A. `ProductHashTable`** | `ProductHashTable.ts` | `Map<ProductId, Product>` + `Map<NormalizedSku, ProductId>` | Acceso directo por ID y lookup exacto por SKU sin recorrer el catálogo. Índice derivado reconstruible desde PostgreSQL. |
| **B. `InvertedIndex`** | `InvertedIndex.ts` | `Map<SearchField, Map<Token, Set<ProductId>>>`, `vocabTokenIndex`, `facetIndex` | Indexa 8 campos (`sku`, `name`, `category`, `species`, `materials`, `attributes`, `characteristics`, `tags`) y facetas. Conserva tanto `VIENESTAR` literal como `BIENESTAR` normalizada. |
| **C. `SetOperations`** | `SetOperations.ts` | Operaciones puras sobre `Set<T>` | Intersección `AND` iniciando por el posting menor ($p_{\min}$), unión `OR` con deduplicación y diferencia. |
| **D. `Trie`** | `Trie.ts` | Árbol de prefijos con `Map<char, TrieNode>` | Autocompletado de texto por prefijo (`insert`, `searchPrefix`, `remove` con poda, `enumerateSuggestions` con límite configurable de 5). Panel independiente de las tarjetas de producto. |
| **E. `RankingEngine`** | `RankingEngine.ts` | Puntuación determinista + `selectTopKByHeap` | Jerarquía explicable con `matchReasons`, desempate estable (`displayName` → `sku`) y opción min-heap top-$k$. Sin ML ni señales inventadas. |
| **F. `RecommendationEngine`** | `RecommendationEngine.ts` | Content-based sobre `InvertedIndex` + Jaccard | Productos `similar` y `complementary` excluyendo el SKU base y productos inactivos. Bloque separado en el detalle del producto. |

Orquestados por **`IndexManager`** (reconstrucción atómica y actualización incremental preservando el último snapshot válido si falla Supabase) y **`SearchService`** (pipeline completo de 9 pasos).

---

## 2. Política de normalización y semántica de consultas

- **Normalización (`normalize.ts`):** minúsculas, eliminación de tildes (`á é í ó ú ü`) **preservando explícitamente la letra `ñ`** (`antirrasguños`, `pequeña`), corrección controlada de erratas reales del Excel (`vienestar` → `bienestar`, `protein` → `proteina`, `antideslisalante` → `antideslizante`, `entirrasguños`/`antirrasgunos` → `antirrasguños`, `cucho` → `caucho`, `parap` → `para`, `pequena` → `pequeña`), alias de dominio controlados (`gym` ↔ `gimnasio`, `comedor` ↔ `comedero`), unión de unidades numéricas (`500 g` → `500g` + `500`, `6 mm` → `6mm` + `6`) y filtrado de stopwords en español.
- **Semántica de filtros:**
  - Múltiples valores dentro de la misma faceta (ej. dos categorías) se combinan con **`OR`**.
  - Facetas distintas (ej. categoría + material + especie + rango de precio) se combinan con **`AND`**.
  - Especie `DOG` o `CAT` incluye automáticamente productos `BOTH` (*perros y gatos*), nunca `UNSPECIFIED`.
  - Consulta multi-token: política por defecto `AND_WITH_OR_FALLBACK` (si `AND` tiene coincidencias, devuelve solo `AND`; si es vacío, ofrece respaldo `OR`), configurable también a `AND` estricto o `OR`.
- **Caso documentado `acero inoxidable`:**
  - En modo `AND`: devuelve únicamente `SKU007` (posee `"acero"` e `"inoxidable"`).
  - En modo `OR`: devuelve `SKU007` en primer lugar y `SKU015` en segundo lugar, porque `SKU015` (*Comedero doble en acero para gatos*) contiene `"acero"` pero no `"inoxidable"`.
- **Caso documentado `perros pequeños` vs. `perros raza pequeña`:**
  - En el Excel verificado, `SKU005` indica literalmente `"RAMPA PARA PERROS PEQUEÑOS"` (sin la palabra `"raza"`), mientras `SKU012` indica `"CAMA PARA PERROS DE RAZA PEQUEÑA"`.
  - La consulta `perros pequeños` devuelve ambos (`SKU005` y `SKU012`); la consulta `perros raza pequeña` devuelve `SKU012` en modo `AND` estricto y `SKU012` (#1) + `SKU005` en modo `OR`.

---

## 3. Análisis de complejidad (Big O)

Variables: $n$ productos, $T$ tokens en vocabulario, $m$ longitud del prefijo, $p$ tamaño de un posting, $p_{\min}$ posting menor, $C$ candidatos únicos procesados, $k$ resultados retornados, $q$ filtros/conjuntos combinados, $a$ atributos por producto.

- **`ProductHashTable`:** en tabla hash convencional, acceso exacto $O(1)$ esperado bajo dispersión adecuada; en JavaScript, `Map` promete **acceso promedio sublineal**, no $O(1)$ estricto formal.
- **`InvertedIndex`:** consulta de un token exacto + recorrido de su posting: $O(p)$ orientativo. La resolución por campo se precomputa **una sola vez por token de consulta** (evitando multiplicar por $C$).
- **`SetOperations`:**
  - `AND`: ordena por tamaño para empezar por $p_{\min}$; coste orientativo esperado $O(p_{\min} \cdot q)$ al comprobar pertenencia en `Set`.
  - `OR`: $O(\sum p_i)$ con deduplicación en `Set`.
- **`Trie`:** localizar un prefijo de longitud $m$ cuesta $O(m)$ esperado; enumerar sugerencias depende del tamaño del subárbol recorrido y el ordenamiento hasta el límite $L$ (5 por defecto).
- **`RankingEngine`:** puntuar $C$ candidatos cuesta $O(C)$ con señales fijas; ordenamiento completo $O(C \log C)$; selección top-$k$ con min-heap `selectTopKByHeap` cuesta $O(C \log k)$.
- **Rangos de precio:** una tabla hash exacta **no resuelve rangos**; en catálogo pequeño se evalúa en memoria sobre los $C$ candidatos y en escalado SQL se usa el índice **B-tree** `idx_products_price_cop` de PostgreSQL.
- **Memoria adicional:** $O(\text{total de postings por campo} + \text{nodos del Trie} + \text{referencias de Map})$, contemplando la duplicación de `ProductId` entre campos indexados.
- **Rigor $C$ vs. $k$:** nunca se afirma que la búsqueda total es $O(k)$ por devolver $k$ elementos, ya que antes de paginar o tomar top-$k$ se procesan los $C$ candidatos filtrados.

---

## 4. Resultados del benchmark reproducible

Ejecutado con `npm --prefix frontend run benchmark` (`tests/benchmark/searchBenchmark.ts`, **Node.js `v26.13.1` en Windows x64**, 4 consultas selectivas por repetición, con calentamiento *warm-up* previo). Mide **latencia local en memoria del motor JS** (separada de la latencia de red hacia Supabase):

| Escala ($n$) | Tiempo de indexación (`build`) | Delta de memoria (`heapUsed`) | Lineal mediana / p95 | Híbrido mediana / p95 | Aceleración |
|---:|---:|---:|---:|---:|---:|
| **20** | `6,17 ms` | `-0,09 MB` | `0,2528 ms` / `0,4628 ms` | `0,1919 ms` / `0,3534 ms` | **1,3×** |
| **1.000** | `78,49 ms` | `7,16 MB` | `11,1094 ms` / `12,3025 ms` | `0,6311 ms` / `1,0768 ms` | **17,6×** |
| **10.000** | `748,49 ms` | `63,32 MB` | `118,0095 ms` / `125,6402 ms` | `6,2254 ms` / `8,2166 ms` | **19,0×** |
| **100.000** | `8.928,16 ms` | `562,31 MB` | `1.204,6615 ms` / `1.231,2981 ms` | `76,2786 ms` / `81,8142 ms` | **15,8×** |

### Conclusiones prácticas de las mediciones

1. Para **20 productos**, tanto el recorrido lineal como el motor híbrido responden por debajo de `0,5 ms`; la indexación en memoria es inmediata (`~6 ms`).
2. A partir de **1.000–10.000 productos**, el motor híbrido reduce la latencia mediana entre **17,6× y 19,0×** frente al escaneo lineal.
3. En **100.000 productos**, el índice en memoria del navegador consumiría ~`562 MB` y tardaría ~`8,9 s` en construirse; por ello el sistema define el umbral `VITE_SEARCH_MEMORY_THRESHOLD=1000` y delega automáticamente desde `App.tsx` + `catalogService.ts` (`buildServerSearchParams` / `searchProductsOnServer`) al RPC SQL server-side `public.search_products_server` respaldado por índices **GIN (`search_vector`)** y **B-tree (`price_cop`)** en PostgreSQL cuando `totalCatalogCount` supera el umbral.
4. **Coherencia con el endurecimiento de inventario y carrito (`20261206000002`):** la revocación de escrituras directas sobre `cart_items` y el aislamiento RPC (`upsert_cart_item`, `remove_cart_item`, `initiate_order_from_cart`) mantienen intacto el acceso `SELECT` y `search_products_server` sobre `public.products` para `anon` y `authenticated`; tras cada checkout o rechazo por stock insuficiente/producto inactivo, `App.tsx` recarga el catálogo desde PostgreSQL y reconstruye atómicamente los índices de `IndexManager` para reflejar el inventario actualizado.
