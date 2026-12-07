import { describe, expect, it } from 'vitest';
import { CATALOG_PRODUCTS } from '../../frontend/src/data/catalogProducts';
import { IndexManager } from '../../frontend/src/search/IndexManager';
import { InvertedIndex } from '../../frontend/src/search/InvertedIndex';
import { ProductHashTable } from '../../frontend/src/search/ProductHashTable';
import { RankingEngine, selectTopKByHeap } from '../../frontend/src/search/RankingEngine';
import { RecommendationEngine } from '../../frontend/src/search/RecommendationEngine';
import { SetOperations } from '../../frontend/src/search/SetOperations';
import { Trie } from '../../frontend/src/search/Trie';

describe('Componentes del motor de búsqueda híbrido', () => {
  it('ProductHashTable: inserta, consulta por ID/SKU, actualiza y elimina', () => {
    const store = new ProductHashTable();
    const p1 = CATALOG_PRODUCTS[0];
    const p2 = CATALOG_PRODUCTS[8]; // SKU009

    store.set(p1);
    store.set(p2);

    expect(store.size).toBe(2);
    expect(store.getById(p1.id)?.sku).toBe('SKU001');
    expect(store.getBySku('sku009')?.id).toBe(p2.id);

    const updated = { ...p1, stock: 99 };
    store.set(updated);
    expect(store.getById(p1.id)?.stock).toBe(99);

    expect(store.delete(p1.id)).toBe(true);
    expect(store.has(p1.id)).toBe(false);
    expect(store.hasSku('SKU001')).toBe(false);
    expect(store.size).toBe(1);
  });

  it('InvertedIndex: indexa postings por campo y limpia al remover producto', () => {
    const index = new InvertedIndex();
    const sku002 = CATALOG_PRODUCTS.find((p) => p.sku === 'SKU002')!;
    const sku009 = CATALOG_PRODUCTS.find((p) => p.sku === 'SKU009')!;

    index.indexProduct(sku002);
    index.indexProduct(sku009);

    expect(index.getFieldPostings('materials', 'fique').has(sku002.id)).toBe(true);
    expect(index.getFieldPostings('materials', 'fique').has(sku009.id)).toBe(true);
    expect(index.getFieldPostings('category', 'bienestar').has(sku002.id)).toBe(true);
    expect(index.getFieldPostings('category', 'vienestar').has(sku002.id)).toBe(true);

    index.removeProduct(sku002.id);
    expect(index.getFieldPostings('materials', 'fique').has(sku002.id)).toBe(false);
    expect(index.getFieldPostings('materials', 'fique').has(sku009.id)).toBe(true);
  });

  it('SetOperations: intersección AND, unión OR, deduplicación y diferencia', () => {
    const a = new Set(['1', '2', '3', '4']);
    const b = new Set(['2', '4']);
    const c = new Set(['2', '5', '4']);

    expect(Array.from(SetOperations.intersectAll([a, b, c])).sort()).toEqual(['2', '4']);
    expect(Array.from(SetOperations.unionAll([b, c])).sort()).toEqual(['2', '4', '5']);
    expect(Array.from(SetOperations.difference(a, b)).sort()).toEqual(['1', '3']);
    expect(SetOperations.intersectAll([a, new Set<string>()]).size).toBe(0);
  });

  it('Trie: autocompletado por prefijo, límite configurable y eliminación con poda', () => {
    const trie = new Trie();
    trie.insert('Rascador para gatos', 'name', 4);
    trie.insert('Rascador desestresante para mascotas', 'name', 3);
    trie.insert('Rampa de cuatro alturas para perros pequeños', 'name', 2);
    trie.insert('rascador', 'term', 5);
    trie.insert('SKU009', 'sku', 5);
    trie.insert('SKU003', 'sku', 5);

    const suggestions = trie.enumerateSuggestions('rasc', 2);
    expect(suggestions.length).toBe(2);
    expect(suggestions.every((s) => s.normalized.startsWith('rasc'))).toBe(true);

    const skuSuggestions = trie.enumerateSuggestions('sku00', 5);
    expect(skuSuggestions.map((s) => s.text)).toContain('SKU009');

    expect(trie.remove('rascador')).toBe(true);
    expect(trie.has('rascador')).toBe(false);
    expect(trie.has('Rascador para gatos')).toBe(true);
  });

  it('RankingEngine: puntuación determinista, desempate estable y top-k heap equivalente', () => {
    const manager = new IndexManager();
    manager.rebuild(CATALOG_PRODUCTS);
    const ranking = new RankingEngine();

    const full = ranking.rank(CATALOG_PRODUCTS, 'rascador', ['rascador'], manager.invertedIndex);
    const top3Sort = full.slice(0, 3);
    const top3Heap = selectTopKByHeap(full, 3);

    expect(top3Heap.map((r) => r.product.sku)).toEqual(top3Sort.map((r) => r.product.sku));
    expect(top3Sort[0].matchReasons.length).toBeGreaterThan(0);
  });

  it('RecommendationEngine: recomienda similares/complementarios y excluye el SKU base', () => {
    const manager = new IndexManager();
    manager.rebuild(CATALOG_PRODUCTS);
    const engine = new RecommendationEngine();

    const sku008 = CATALOG_PRODUCTS.find((p) => p.sku === 'SKU008')!;
    const recs = engine.recommend(sku008.id, manager.store, manager.invertedIndex, {
      limit: 4,
      onlyInStock: true,
    });

    expect(recs.length).toBeGreaterThan(0);
    expect(recs.length).toBeLessThanOrEqual(4);
    expect(recs.some((r) => r.product.sku === 'SKU008')).toBe(false);
    expect(recs.every((r) => r.reasons.length > 0)).toBe(true);
  });

  it('IndexManager: rebuild, upsert y remove actualizan versión y mantienen consistencia', () => {
    const manager = new IndexManager();
    manager.rebuild(CATALOG_PRODUCTS);
    const metaBefore = manager.getSnapshotMeta();
    expect(metaBefore.productCount).toBe(20);
    expect(metaBefore.version).toBe(1);

    const modified = { ...CATALOG_PRODUCTS[0], stock: 0 };
    manager.upsertProduct(modified);
    expect(manager.store.getBySku('SKU001')?.stock).toBe(0);
    expect(manager.getSnapshotMeta().version).toBe(2);

    manager.removeProduct(CATALOG_PRODUCTS[0].id);
    expect(manager.store.size).toBe(19);
    expect(manager.store.getBySku('SKU001')).toBeUndefined();
  });
});
