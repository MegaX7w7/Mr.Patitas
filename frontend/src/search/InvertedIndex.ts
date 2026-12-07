import type { Product, SearchField } from '../types/product';
import { expandDomainAliases, normalizeSku, normalizeText, tokenize } from './normalize';

export interface InvertedIndexStats {
  indexedProducts: number;
  distinctTokens: number;
  totalPostings: number;
  fieldsIndexed: SearchField[];
}

export interface ResolvedTokenPostings {
  token: string;
  exactByField: Map<SearchField, ReadonlySet<string>>;
  prefixByField: Map<SearchField, Set<string>>;
}

export class InvertedIndex {
  private readonly fieldIndex = new Map<SearchField, Map<string, Set<string>>>();
  private readonly globalTokenIndex = new Map<string, Set<string>>();
  private readonly vocabTokenIndex = new Map<string, Set<string>>();
  private readonly facetIndex = new Map<
    'category' | 'species' | 'material',
    Map<string, Set<string>>
  >();
  private readonly productTokens = new Map<string, Array<{ field: SearchField; token: string }>>();
  private readonly productFacets = new Map<
    string,
    Array<{ facet: 'category' | 'species' | 'material'; value: string }>
  >();

  private addTokenToField(field: SearchField, token: string, productId: string): void {
    let tokenMap = this.fieldIndex.get(field);
    if (!tokenMap) {
      tokenMap = new Map<string, Set<string>>();
      this.fieldIndex.set(field, tokenMap);
    }

    let posting = tokenMap.get(token);
    if (!posting) {
      posting = new Set<string>();
      tokenMap.set(token, posting);
    }
    posting.add(productId);

    let globalPosting = this.globalTokenIndex.get(token);
    if (!globalPosting) {
      globalPosting = new Set<string>();
      this.globalTokenIndex.set(token, globalPosting);
    }
    globalPosting.add(productId);

    if (field !== 'sku') {
      let vocabPosting = this.vocabTokenIndex.get(token);
      if (!vocabPosting) {
        vocabPosting = new Set<string>();
        this.vocabTokenIndex.set(token, vocabPosting);
      }
      vocabPosting.add(productId);
    }

    const record = this.productTokens.get(productId);
    if (record) {
      record.push({ field, token });
    }
  }

  private addFacet(
    facet: 'category' | 'species' | 'material',
    value: string,
    productId: string,
  ): void {
    const normalized = normalizeText(value);
    if (!normalized) return;

    let valueMap = this.facetIndex.get(facet);
    if (!valueMap) {
      valueMap = new Map<string, Set<string>>();
      this.facetIndex.set(facet, valueMap);
    }

    let posting = valueMap.get(normalized);
    if (!posting) {
      posting = new Set<string>();
      valueMap.set(normalized, posting);
    }
    posting.add(productId);

    const record = this.productFacets.get(productId);
    if (record) {
      record.push({ facet, value: normalized });
    }
  }

  private indexFieldText(field: SearchField, text: string, productId: string): void {
    const tokens = tokenize(text);
    for (const token of tokens) {
      for (const alias of expandDomainAliases(token)) {
        this.addTokenToField(field, alias, productId);
      }
    }
  }

  indexProduct(product: Product): void {
    if (this.productTokens.has(product.id)) {
      this.removeProduct(product.id);
    }

    this.productTokens.set(product.id, []);
    this.productFacets.set(product.id, []);

    const normalizedSku = normalizeSku(product.sku).toLowerCase();
    this.addTokenToField('sku', normalizedSku, product.id);

    this.indexFieldText('name', product.displayName, product.id);

    this.indexFieldText('category', `${product.category} ${product.categorySource}`, product.id);
    const literalCategorySource = normalizeText(product.categorySource);
    if (literalCategorySource) {
      this.addTokenToField('category', literalCategorySource, product.id);
    }
    this.addFacet('category', product.category, product.id);

    this.addFacet('species', product.species.toLowerCase(), product.id);
    if (product.speciesEvidence) {
      this.indexFieldText('species', product.speciesEvidence, product.id);
    }

    for (const material of product.materials) {
      this.indexFieldText('materials', material, product.id);
      this.addFacet('material', material, product.id);
    }

    for (const attribute of product.attributes) {
      this.indexFieldText('attributes', attribute, product.id);
    }

    this.indexFieldText(
      'characteristics',
      `${product.sourceCharacteristics} ${product.normalizedCharacteristics}`,
      product.id,
    );

    for (const tag of product.tags) {
      this.indexFieldText('tags', tag, product.id);
    }
  }

  removeProduct(productId: string): void {
    const tokenEntries = this.productTokens.get(productId);
    if (tokenEntries) {
      for (const { field, token } of tokenEntries) {
        const tokenMap = this.fieldIndex.get(field);
        const posting = tokenMap?.get(token);
        if (posting) {
          posting.delete(productId);
          if (posting.size === 0) tokenMap?.delete(token);
        }

        let stillInAnyField = false;
        let stillInVocabField = false;
        for (const [f, map] of this.fieldIndex.entries()) {
          if (map.get(token)?.has(productId)) {
            stillInAnyField = true;
            if (f !== 'sku') stillInVocabField = true;
          }
        }
        if (!stillInAnyField) {
          const globalPosting = this.globalTokenIndex.get(token);
          if (globalPosting) {
            globalPosting.delete(productId);
            if (globalPosting.size === 0) this.globalTokenIndex.delete(token);
          }
        }
        if (!stillInVocabField) {
          const vocabPosting = this.vocabTokenIndex.get(token);
          if (vocabPosting) {
            vocabPosting.delete(productId);
            if (vocabPosting.size === 0) this.vocabTokenIndex.delete(token);
          }
        }
      }
      this.productTokens.delete(productId);
    }

    const facetEntries = this.productFacets.get(productId);
    if (facetEntries) {
      for (const { facet, value } of facetEntries) {
        const valueMap = this.facetIndex.get(facet);
        const posting = valueMap?.get(value);
        if (posting) {
          posting.delete(productId);
          if (posting.size === 0) valueMap?.delete(value);
        }
      }
      this.productFacets.delete(productId);
    }
  }

  clear(): void {
    this.fieldIndex.clear();
    this.globalTokenIndex.clear();
    this.vocabTokenIndex.clear();
    this.facetIndex.clear();
    this.productTokens.clear();
    this.productFacets.clear();
  }

  getFieldPostings(field: SearchField, token: string): ReadonlySet<string> {
    const normalized = normalizeText(token);
    return this.fieldIndex.get(field)?.get(normalized) ?? new Set<string>();
  }

  getTokenPostings(token: string, allowPrefix = true): Set<string> {
    const normalized = normalizeText(token);
    const result = new Set<string>();
    if (!normalized) return result;

    const exact = this.globalTokenIndex.get(normalized);
    if (exact) {
      for (const id of exact) result.add(id);
    }

    if (allowPrefix && normalized.length >= 3) {
      if (normalized.startsWith('sku')) {
        const skuMap = this.fieldIndex.get('sku');
        if (skuMap) {
          for (const [indexedSku, posting] of skuMap.entries()) {
            if (indexedSku !== normalized && indexedSku.startsWith(normalized)) {
              for (const id of posting) result.add(id);
            }
          }
        }
      } else {
        for (const [indexedToken, posting] of this.vocabTokenIndex.entries()) {
          if (indexedToken !== normalized && indexedToken.startsWith(normalized)) {
            for (const id of posting) result.add(id);
          }
        }
      }
    }

    return result;
  }

  resolveTokenPostings(token: string): ResolvedTokenPostings {
    const normalized = normalizeText(token);
    const exactByField = new Map<SearchField, ReadonlySet<string>>();
    const prefixByField = new Map<SearchField, Set<string>>();

    if (!normalized) {
      return { token: normalized, exactByField, prefixByField };
    }

    for (const [field, tokenMap] of this.fieldIndex.entries()) {
      const exact = tokenMap.get(normalized);
      if (exact && exact.size > 0) {
        exactByField.set(field, exact);
      }

      if (normalized.length >= 3) {
        if (field === 'sku' && !normalized.startsWith('sku')) {
          continue;
        }
        let prefixSet: Set<string> | null = null;
        for (const [indexedToken, posting] of tokenMap.entries()) {
          if (indexedToken !== normalized && indexedToken.startsWith(normalized)) {
            if (!prefixSet) prefixSet = new Set<string>();
            for (const id of posting) prefixSet.add(id);
          }
        }
        if (prefixSet && prefixSet.size > 0) {
          prefixByField.set(field, prefixSet);
        }
      }
    }

    return { token: normalized, exactByField, prefixByField };
  }

  getFacetPostings(facet: 'category' | 'species' | 'material', value: string): ReadonlySet<string> {
    const normalized = normalizeText(value);
    return this.facetIndex.get(facet)?.get(normalized) ?? new Set<string>();
  }

  getFacetValues(facet: 'category' | 'species' | 'material'): string[] {
    const valueMap = this.facetIndex.get(facet);
    if (!valueMap) return [];
    return Array.from(valueMap.keys()).sort((a, b) => a.localeCompare(b, 'es'));
  }

  getStats(): InvertedIndexStats {
    let totalPostings = 0;
    for (const tokenMap of this.fieldIndex.values()) {
      for (const posting of tokenMap.values()) {
        totalPostings += posting.size;
      }
    }

    return {
      indexedProducts: this.productTokens.size,
      distinctTokens: this.vocabTokenIndex.size,
      totalPostings,
      fieldsIndexed: Array.from(this.fieldIndex.keys()),
    };
  }
}
