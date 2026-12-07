import type { Product, RecommendationItem } from '../types/product';
import type { InvertedIndex } from './InvertedIndex';
import type { ProductHashTable } from './ProductHashTable';
import { SetOperations } from './SetOperations';

const COMPLEMENTARY_CATEGORY_PAIRS: Record<string, readonly string[]> = {
  ALIMENTO: ['BIENESTAR'],
  BIENESTAR: ['JUGUETES', 'ALIMENTO'],
  JUGUETES: ['DESCANSO', 'BIENESTAR'],
  DESCANSO: ['JUGUETES', 'BIENESTAR'],
};

function jaccardSimilarity(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a.map((item) => item.toLowerCase()));
  const setB = new Set(b.map((item) => item.toLowerCase()));
  const intersection = SetOperations.intersectTwo(setA, setB).size;
  const union = SetOperations.unionAll([setA, setB]).size;
  return union === 0 ? 0 : intersection / union;
}

function areSpeciesCompatible(base: Product, candidate: Product): boolean {
  if (base.species === 'UNSPECIFIED' || candidate.species === 'UNSPECIFIED') return false;
  if (base.species === candidate.species) return true;
  if (base.species === 'BOTH' || candidate.species === 'BOTH') return true;
  return false;
}

export class RecommendationEngine {
  recommend(
    productId: string,
    store: ProductHashTable,
    index: InvertedIndex,
    options?: { limit?: number; onlyInStock?: boolean },
  ): RecommendationItem[] {
    const base = store.getById(productId);
    if (!base || !base.isActive) return [];

    const limit = options?.limit ?? 4;
    const onlyInStock = options?.onlyInStock ?? true;

    const candidateSets: Array<ReadonlySet<string>> = [];
    candidateSets.push(index.getFacetPostings('category', base.category));

    const complementaryCategories = COMPLEMENTARY_CATEGORY_PAIRS[base.category] ?? [];
    for (const compCat of complementaryCategories) {
      candidateSets.push(index.getFacetPostings('category', compCat));
    }

    if (base.species !== 'UNSPECIFIED') {
      candidateSets.push(index.getFacetPostings('species', base.species.toLowerCase()));
      candidateSets.push(index.getFacetPostings('species', 'both'));
    }

    for (const material of base.materials) {
      candidateSets.push(index.getFacetPostings('material', material));
    }

    const candidateIds = SetOperations.unionAll(candidateSets);
    candidateIds.delete(base.id);

    const recommendations: RecommendationItem[] = [];

    for (const candidateId of candidateIds) {
      const candidate = store.getById(candidateId);
      if (!candidate || !candidate.isActive) continue;
      if (candidate.sku === base.sku) continue;
      if (onlyInStock && candidate.stock <= 0) continue;

      let score = 0;
      const reasons: string[] = [];
      let isSimilar = false;
      let isComplementary = false;

      if (candidate.category === base.category) {
        score += 35;
        isSimilar = true;
        reasons.push(`Misma categoría (${candidate.category})`);
      } else if (complementaryCategories.includes(candidate.category)) {
        score += 18;
        isComplementary = true;
        reasons.push(`Categoría complementaria (${candidate.category})`);
      }

      if (areSpeciesCompatible(base, candidate)) {
        score += 25;
        reasons.push(
          candidate.species === 'BOTH'
            ? 'Apto para perros y gatos'
            : `Misma especie (${candidate.speciesEvidence})`,
        );
      }

      const materialSim = jaccardSimilarity(base.materials, candidate.materials);
      if (materialSim > 0) {
        score += Math.round(materialSim * 30);
        isSimilar = true;
        reasons.push('Material compartido');
      }

      const attributeSim = jaccardSimilarity(
        [...base.attributes, ...base.tags],
        [...candidate.attributes, ...candidate.tags],
      );
      if (attributeSim > 0) {
        score += Math.round(attributeSim * 25);
        reasons.push('Atributos relacionados');
      }

      const maxPrice = Math.max(base.priceCop, candidate.priceCop, 1);
      const priceRatio = Math.min(base.priceCop, candidate.priceCop) / maxPrice;
      if (priceRatio >= 0.5) {
        score += 8;
      }

      if (score <= 0) continue;

      recommendations.push({
        product: candidate,
        score,
        reasons: reasons.slice(0, 3),
        relationType: isSimilar ? 'similar' : isComplementary ? 'complementary' : 'similar',
      });
    }

    recommendations.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const nameDiff = a.product.displayName.localeCompare(b.product.displayName, 'es');
      if (nameDiff !== 0) return nameDiff;
      return a.product.sku.localeCompare(b.product.sku, 'es');
    });

    return recommendations.slice(0, limit);
  }
}
