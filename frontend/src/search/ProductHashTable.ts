import type { Product } from '../types/product';
import { normalizeSku } from './normalize';

export class ProductHashTable {
  private readonly byId = new Map<string, Product>();
  private readonly skuToId = new Map<string, string>();

  set(product: Product): void {
    const existing = this.byId.get(product.id);
    if (existing) {
      const oldSku = normalizeSku(existing.sku);
      if (this.skuToId.get(oldSku) === product.id) {
        this.skuToId.delete(oldSku);
      }
    }

    const normalizedSku = normalizeSku(product.sku);
    const conflictingId = this.skuToId.get(normalizedSku);
    if (conflictingId && conflictingId !== product.id) {
      this.byId.delete(conflictingId);
    }

    this.byId.set(product.id, product);
    this.skuToId.set(normalizedSku, product.id);
  }

  getById(id: string): Product | undefined {
    return this.byId.get(id);
  }

  getBySku(sku: string): Product | undefined {
    const id = this.skuToId.get(normalizeSku(sku));
    return id ? this.byId.get(id) : undefined;
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  hasSku(sku: string): boolean {
    return this.skuToId.has(normalizeSku(sku));
  }

  delete(id: string): boolean {
    const existing = this.byId.get(id);
    if (!existing) return false;

    this.byId.delete(id);
    const normalizedSku = normalizeSku(existing.sku);
    if (this.skuToId.get(normalizedSku) === id) {
      this.skuToId.delete(normalizedSku);
    }
    return true;
  }

  replaceAll(products: readonly Product[]): void {
    this.clear();
    for (const product of products) {
      this.set(product);
    }
  }

  clear(): void {
    this.byId.clear();
    this.skuToId.clear();
  }

  values(): Product[] {
    return Array.from(this.byId.values());
  }

  get size(): number {
    return this.byId.size;
  }
}
