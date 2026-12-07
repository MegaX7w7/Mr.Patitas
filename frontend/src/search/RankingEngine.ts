import type { Product, SearchField, SearchResultItem } from '../types/product';
import type { InvertedIndex, ResolvedTokenPostings } from './InvertedIndex';
import { normalizeSku, normalizeText } from './normalize';

export const RANKING_WEIGHTS = {
  skuExact: 1000,
  nameExact: 300,
  nameStartsWith: 180,
  namePhrase: 140,
  characteristicsPhrase: 70,
  tokenInName: 65,
  tokenInMaterials: 50,
  tokenInAttributes: 45,
  tokenInCharacteristics: 35,
  tokenInCategory: 30,
  tokenInSpecies: 30,
  tokenInTags: 20,
  prefixFallback: 15,
  allTokensMatchedBonus: 40,
  inStockBoost: 5,
} as const;

const FIELD_LABELS: Record<SearchField, string> = {
  sku: 'SKU',
  name: 'Nombre',
  category: 'Categoría',
  species: 'Especie',
  materials: 'Material',
  attributes: 'Atributo',
  characteristics: 'Características',
  tags: 'Etiqueta',
};

function compareResults(a: SearchResultItem, b: SearchResultItem): number {
  if (b.score !== a.score) return b.score - a.score;
  const nameDiff = a.product.displayName.localeCompare(b.product.displayName, 'es');
  if (nameDiff !== 0) return nameDiff;
  return a.product.sku.localeCompare(b.product.sku, 'es');
}

export function selectTopKByHeap(
  items: readonly SearchResultItem[],
  k: number,
): SearchResultItem[] {
  if (k <= 0 || items.length === 0) return [];
  if (k >= items.length) return [...items].sort(compareResults);

  const heap: SearchResultItem[] = [];
  const isWorse = (a: SearchResultItem, b: SearchResultItem): boolean => compareResults(a, b) > 0;

  const siftUp = (index: number): void => {
    let i = index;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (isWorse(heap[i], heap[parent])) {
        [heap[i], heap[parent]] = [heap[parent], heap[i]];
        i = parent;
      } else {
        break;
      }
    }
  };

  const siftDown = (index: number): void => {
    let i = index;
    const len = heap.length;
    while (true) {
      const left = i * 2 + 1;
      const right = left + 1;
      let worst = i;
      if (left < len && isWorse(heap[left], heap[worst])) worst = left;
      if (right < len && isWorse(heap[right], heap[worst])) worst = right;
      if (worst === i) break;
      [heap[i], heap[worst]] = [heap[worst], heap[i]];
      i = worst;
    }
  };

  for (const item of items) {
    if (heap.length < k) {
      heap.push(item);
      siftUp(heap.length - 1);
    } else if (compareResults(item, heap[0]) < 0) {
      heap[0] = item;
      siftDown(0);
    }
  }

  return heap.sort(compareResults);
}

export class RankingEngine {
  scoreCandidate(
    product: Product,
    normalizedQuery: string,
    querySku: string,
    resolvedTokens: readonly ResolvedTokenPostings[],
  ): SearchResultItem {
    let score = 0;
    const reasons = new Set<string>();
    const matchedFieldsSet = new Set<SearchField>();

    if (normalizedQuery) {
      if (querySku === normalizeSku(product.sku)) {
        score += RANKING_WEIGHTS.skuExact;
        reasons.add(`SKU exacto (${product.sku})`);
        matchedFieldsSet.add('sku');
      }

      const normalizedName = normalizeText(product.displayName);
      if (normalizedName === normalizedQuery) {
        score += RANKING_WEIGHTS.nameExact;
        reasons.add('Nombre exacto');
        matchedFieldsSet.add('name');
      } else if (normalizedName.startsWith(normalizedQuery)) {
        score += RANKING_WEIGHTS.nameStartsWith;
        reasons.add('Nombre comienza por la consulta');
        matchedFieldsSet.add('name');
      } else if (resolvedTokens.length > 1 && normalizedName.includes(normalizedQuery)) {
        score += RANKING_WEIGHTS.namePhrase;
        reasons.add('Frase encontrada en nombre');
        matchedFieldsSet.add('name');
      }

      if (resolvedTokens.length > 1) {
        const normalizedDesc = normalizeText(
          `${product.sourceCharacteristics} ${product.normalizedCharacteristics}`,
        );
        if (normalizedDesc.includes(normalizedQuery)) {
          score += RANKING_WEIGHTS.characteristicsPhrase;
          reasons.add('Frase encontrada en características');
          matchedFieldsSet.add('characteristics');
        }
      }
    }

    let matchedTokenCount = 0;

    for (const resolved of resolvedTokens) {
      let tokenMatchedExact = false;
      let prefixFieldHit: SearchField | null = null;

      for (const [field, posting] of resolved.exactByField.entries()) {
        if (!posting.has(product.id)) continue;
        tokenMatchedExact = true;
        matchedFieldsSet.add(field);

        switch (field) {
          case 'sku':
            score += RANKING_WEIGHTS.skuExact;
            reasons.add(`SKU (${product.sku})`);
            break;
          case 'name':
            score += RANKING_WEIGHTS.tokenInName;
            reasons.add('Coincidencia en nombre');
            break;
          case 'materials':
            score += RANKING_WEIGHTS.tokenInMaterials;
            reasons.add(`Material (${product.materials.join(', ')})`);
            break;
          case 'attributes':
            score += RANKING_WEIGHTS.tokenInAttributes;
            reasons.add('Coincidencia en atributos');
            break;
          case 'characteristics':
            score += RANKING_WEIGHTS.tokenInCharacteristics;
            reasons.add('Coincidencia en características');
            break;
          case 'category':
            score += RANKING_WEIGHTS.tokenInCategory;
            reasons.add(`Categoría (${product.category})`);
            break;
          case 'species':
            score += RANKING_WEIGHTS.tokenInSpecies;
            reasons.add(`Especie (${product.speciesEvidence})`);
            break;
          case 'tags':
            score += RANKING_WEIGHTS.tokenInTags;
            reasons.add('Etiqueta relacionada');
            break;
        }
      }

      if (!tokenMatchedExact) {
        for (const [field, posting] of resolved.prefixByField.entries()) {
          if (posting.has(product.id)) {
            prefixFieldHit = field;
            break;
          }
        }
        if (prefixFieldHit) {
          score += RANKING_WEIGHTS.prefixFallback;
          matchedFieldsSet.add(prefixFieldHit);
          reasons.add(`Coincidencia parcial en ${FIELD_LABELS[prefixFieldHit].toLowerCase()}`);
        }
      }

      if (tokenMatchedExact || prefixFieldHit) {
        matchedTokenCount += 1;
      }
    }

    if (resolvedTokens.length > 1 && matchedTokenCount === resolvedTokens.length) {
      score += RANKING_WEIGHTS.allTokensMatchedBonus;
    }

    if (product.stock > 0) {
      score += RANKING_WEIGHTS.inStockBoost;
    }

    if (reasons.size === 0) {
      reasons.add(`Categoría ${product.category}`);
    }

    return {
      product,
      score,
      matchReasons: Array.from(reasons),
      matchedFields: Array.from(matchedFieldsSet),
    };
  }

  rank(
    candidates: readonly Product[],
    normalizedQuery: string,
    queryTokens: readonly string[],
    invertedIndex: InvertedIndex,
    options?: { topK?: number; useHeap?: boolean },
  ): SearchResultItem[] {
    const resolvedTokens = queryTokens.map((t) => invertedIndex.resolveTokenPostings(t));
    const querySku = normalizeSku(normalizedQuery);

    const scored = candidates.map((product) =>
      this.scoreCandidate(product, normalizedQuery, querySku, resolvedTokens),
    );

    if (options?.useHeap && options.topK && options.topK < scored.length) {
      return selectTopKByHeap(scored, options.topK);
    }

    scored.sort(compareResults);
    if (options?.topK) {
      return scored.slice(0, options.topK);
    }
    return scored;
  }
}
