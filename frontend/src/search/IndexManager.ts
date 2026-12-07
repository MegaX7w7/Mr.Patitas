import type { Product } from '../types/product';
import { InvertedIndex, type InvertedIndexStats } from './InvertedIndex';
import { ProductHashTable } from './ProductHashTable';
import { Trie } from './Trie';
import { tokenize } from './normalize';

export interface IndexSnapshotMeta {
  version: number;
  lastRebuiltAt: string | null;
  productCount: number;
  trieNodes: number;
  invertedIndex: InvertedIndexStats;
}

export class IndexManager {
  readonly store = new ProductHashTable();
  readonly invertedIndex = new InvertedIndex();
  readonly trie = new Trie();

  private version = 0;
  private lastRebuiltAt: string | null = null;

  private insertProductIntoTrie(product: Product): void {
    this.trie.insert(product.sku, 'sku', 5);
    this.trie.insert(product.displayName, 'name', 4);
    this.trie.insert(product.category.toLowerCase(), 'category', 2);

    for (const material of product.materials) {
      this.trie.insert(material, 'material', 3);
    }

    for (const attribute of product.attributes) {
      if (attribute.length >= 3) {
        this.trie.insert(attribute, 'term', 2);
      }
    }

    for (const token of tokenize(product.displayName)) {
      if (token.length >= 3) {
        this.trie.insert(token, 'term', 1);
      }
    }
  }

  rebuild(products: readonly Product[]): void {
    const activeProducts = products.filter((p) => p.isActive);

    this.store.replaceAll(activeProducts);
    this.invertedIndex.clear();
    this.trie.clear();

    for (const product of activeProducts) {
      this.invertedIndex.indexProduct(product);
      this.insertProductIntoTrie(product);
    }

    this.version += 1;
    this.lastRebuiltAt = new Date().toISOString();
  }

  upsertProduct(product: Product): void {
    if (!product.isActive) {
      this.removeProduct(product.id);
      return;
    }

    const hadPrevious = this.store.has(product.id);
    this.store.set(product);
    this.invertedIndex.indexProduct(product);

    if (hadPrevious) {
      this.trie.clear();
      for (const item of this.store.values()) {
        this.insertProductIntoTrie(item);
      }
    } else {
      this.insertProductIntoTrie(product);
    }

    this.version += 1;
    this.lastRebuiltAt = new Date().toISOString();
  }

  removeProduct(productId: string): boolean {
    const removed = this.store.delete(productId);
    if (!removed) return false;

    this.invertedIndex.removeProduct(productId);
    this.trie.clear();
    for (const item of this.store.values()) {
      this.insertProductIntoTrie(item);
    }

    this.version += 1;
    this.lastRebuiltAt = new Date().toISOString();
    return true;
  }

  getSnapshotMeta(): IndexSnapshotMeta {
    return {
      version: this.version,
      lastRebuiltAt: this.lastRebuiltAt,
      productCount: this.store.size,
      trieNodes: this.trie.getNodeCount(),
      invertedIndex: this.invertedIndex.getStats(),
    };
  }
}
