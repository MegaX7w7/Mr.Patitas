import type {
  Product,
  ProductSpecies,
  RecommendationItem,
  SearchFilters,
  SearchResponse,
  SuggestionItem,
} from '../types/product';
import { IndexManager, type IndexSnapshotMeta } from './IndexManager';
import { RankingEngine } from './RankingEngine';
import { RecommendationEngine } from './RecommendationEngine';
import { SetOperations } from './SetOperations';
import { looksLikeSku, normalizeSku, normalizeText, tokenize } from './normalize';

export interface SearchOptions {
  page?: number;
  pageSize?: number;
  useHeapTopK?: boolean;
}

export interface AvailableFacets {
  categories: string[];
  materials: string[];
  species: ProductSpecies[];
  minPriceCop: number;
  maxPriceCop: number;
}

export class SearchService {
  readonly indexManager = new IndexManager();
  readonly rankingEngine = new RankingEngine();
  readonly recommendationEngine = new RecommendationEngine();

  private readonly memoryThreshold: number;

  constructor(initialProducts?: readonly Product[], memoryThreshold = 1000) {
    this.memoryThreshold = memoryThreshold;
    if (initialProducts && initialProducts.length > 0) {
      this.indexManager.rebuild(initialProducts);
    }
  }

  shouldDelegateToServerSql(catalogSize: number): boolean {
    return catalogSize > this.memoryThreshold;
  }

  loadCatalog(products: readonly Product[]): void {
    this.indexManager.rebuild(products);
  }

  getById(id: string): Product | undefined {
    return this.indexManager.store.getById(id);
  }

  getBySku(sku: string): Product | undefined {
    return this.indexManager.store.getBySku(sku);
  }

  suggest(prefix: string, limit = 5): SuggestionItem[] {
    return this.indexManager.trie.enumerateSuggestions(prefix, limit);
  }

  recommend(productId: string, limit = 4, onlyInStock = true): RecommendationItem[] {
    return this.recommendationEngine.recommend(
      productId,
      this.indexManager.store,
      this.indexManager.invertedIndex,
      { limit, onlyInStock },
    );
  }

  getFacets(): AvailableFacets {
    const products = this.indexManager.store.values();
    const categorySet = new Set<string>();
    const materialSet = new Set<string>();
    let minPrice = Number.POSITIVE_INFINITY;
    let maxPrice = 0;

    for (const p of products) {
      categorySet.add(p.category);
      for (const m of p.materials) materialSet.add(m);
      if (p.priceCop < minPrice) minPrice = p.priceCop;
      if (p.priceCop > maxPrice) maxPrice = p.priceCop;
    }

    return {
      categories: Array.from(categorySet).sort((a, b) => a.localeCompare(b, 'es')),
      materials: Array.from(materialSet).sort((a, b) => a.localeCompare(b, 'es')),
      species: ['DOG', 'CAT', 'BOTH', 'UNSPECIFIED'],
      minPriceCop: Number.isFinite(minPrice) ? minPrice : 0,
      maxPriceCop: maxPrice,
    };
  }

  getIndexStats(): IndexSnapshotMeta {
    return this.indexManager.getSnapshotMeta();
  }

  private getFacetCandidateIds(filters: SearchFilters): Set<string> | null {
    const facetIntersectionSets: Array<ReadonlySet<string>> = [];
    const index = this.indexManager.invertedIndex;

    if (filters.categories && filters.categories.length > 0) {
      const catSets = filters.categories.map((cat) => index.getFacetPostings('category', cat));
      facetIntersectionSets.push(SetOperations.unionAll(catSets));
    }

    if (filters.species && filters.species.length > 0) {
      const speciesSets: Array<ReadonlySet<string>> = [];
      for (const sp of filters.species) {
        speciesSets.push(index.getFacetPostings('species', sp.toLowerCase()));
        if (sp === 'DOG' || sp === 'CAT') {
          speciesSets.push(index.getFacetPostings('species', 'both'));
        }
      }
      facetIntersectionSets.push(SetOperations.unionAll(speciesSets));
    }

    if (filters.materials && filters.materials.length > 0) {
      const matSets = filters.materials.map((mat) => index.getFacetPostings('material', mat));
      facetIntersectionSets.push(SetOperations.unionAll(matSets));
    }

    if (facetIntersectionSets.length === 0) return null;
    return SetOperations.intersectAll(facetIntersectionSets);
  }

  private matchesNumericAndStockFilters(product: Product, filters: SearchFilters): boolean {
    if (filters.inStockOnly && product.stock <= 0) return false;
    if (
      filters.minPriceCop !== undefined &&
      filters.minPriceCop !== null &&
      product.priceCop < filters.minPriceCop
    ) {
      return false;
    }
    if (
      filters.maxPriceCop !== undefined &&
      filters.maxPriceCop !== null &&
      product.priceCop > filters.maxPriceCop
    ) {
      return false;
    }
    return true;
  }

  search(
    rawQuery: string,
    filters: SearchFilters = {},
    options: SearchOptions = {},
  ): SearchResponse {
    const page = Math.max(1, options.page ?? 1);
    const pageSize = Math.max(1, options.pageSize ?? 20);
    const normalizedQuery = normalizeText(rawQuery);
    const queryTokens = tokenize(rawQuery);
    const policy = filters.queryTokenPolicy ?? 'AND_WITH_OR_FALLBACK';

    const facetIds = this.getFacetCandidateIds(filters);
    const store = this.indexManager.store;
    const index = this.indexManager.invertedIndex;

    if (rawQuery.trim() && looksLikeSku(rawQuery)) {
      const directProduct = store.getBySku(normalizeSku(rawQuery));
      if (directProduct) {
        const passesFacets = facetIds === null || facetIds.has(directProduct.id);
        const passesRange = this.matchesNumericAndStockFilters(directProduct, filters);
        if (passesFacets && passesRange) {
          const ranked = this.rankingEngine.rank(
            [directProduct],
            normalizedQuery,
            queryTokens,
            index,
          );
          return {
            items: ranked,
            totalCandidates: 1,
            totalMatches: 1,
            page: 1,
            pageSize,
            appliedPolicy: 'SKU_DIRECT',
            normalizedQuery,
          };
        }
      }
    }

    let textIds: Set<string> | null = null;
    let appliedPolicy: SearchResponse['appliedPolicy'] = 'FILTER_ONLY';

    if (queryTokens.length > 0) {
      const tokenPostings = queryTokens.map((token) => index.getTokenPostings(token, true));

      if (policy === 'OR') {
        textIds = SetOperations.unionAll(tokenPostings);
        appliedPolicy = 'OR';
      } else {
        const andResult = SetOperations.intersectAll(tokenPostings);
        if (andResult.size > 0 || policy === 'AND') {
          textIds = andResult;
          appliedPolicy = 'AND';
        } else {
          textIds = SetOperations.unionAll(tokenPostings);
          appliedPolicy = 'OR_FALLBACK';
        }
      }
    }

    let candidateIds: Set<string>;
    if (textIds !== null && facetIds !== null) {
      candidateIds = SetOperations.intersectTwo(textIds, facetIds);
    } else if (textIds !== null) {
      candidateIds = textIds;
    } else if (facetIds !== null) {
      candidateIds = facetIds;
    } else {
      candidateIds = new Set(store.values().map((p) => p.id));
    }

    const candidates: Product[] = [];
    for (const id of candidateIds) {
      const product = store.getById(id);
      if (product && this.matchesNumericAndStockFilters(product, filters)) {
        candidates.push(product);
      }
    }

    const totalCandidates = candidates.length;

    const neededForPage = page * pageSize;
    const rankedAll = this.rankingEngine.rank(candidates, normalizedQuery, queryTokens, index, {
      topK: options.useHeapTopK ? neededForPage : undefined,
      useHeap: options.useHeapTopK,
    });

    const start = (page - 1) * pageSize;
    const items = rankedAll.slice(start, start + pageSize);

    return {
      items,
      totalCandidates,
      totalMatches: totalCandidates,
      page,
      pageSize,
      appliedPolicy,
      normalizedQuery,
    };
  }
}
