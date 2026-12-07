import { performance } from 'node:perf_hooks';
import { CATALOG_PRODUCTS } from '../../frontend/src/data/catalogProducts.ts';
import { SearchService } from '../../frontend/src/search/SearchService.ts';
import { normalizeText, tokenize } from '../../frontend/src/search/normalize.ts';
import type { Product } from '../../frontend/src/types/product.ts';

const SCALES = [20, 1_000, 10_000, 100_000] as const;

function generateSyntheticCatalog(size: number): Product[] {
  const result: Product[] = [];
  for (let i = 0; i < size; i += 1) {
    const base = CATALOG_PRODUCTS[i % CATALOG_PRODUCTS.length];
    const skuNum = String(i + 1).padStart(3, '0');
    const batchTag = `lote${Math.floor(i / 20) + 1}`;
    result.push({
      ...base,
      id: `bench-${i + 1}`,
      sku: `SKU${skuNum}`,
      priceCop: base.priceCop + (i % 5) * 1000,
      tags: [...base.tags, batchTag],
    });
  }
  return result;
}

function linearSearch(products: readonly Product[], query: string, category?: string): Product[] {
  const tokens = tokenize(query);
  const normQuery = normalizeText(query);

  return products.filter((p) => {
    if (category && p.category !== category) return false;
    if (!normQuery) return true;
    const haystack = normalizeText(
      `${p.sku} ${p.displayName} ${p.category} ${p.speciesEvidence} ${p.sourceCharacteristics} ${p.materials.join(' ')} ${p.attributes.join(' ')} ${p.tags.join(' ')}`,
    );
    return tokens.every((t) => haystack.includes(t));
  });
}

function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

function measureLatencies(
  fn: () => void,
  warmupRuns: number,
  measuredRuns: number,
): { medianMs: number; p95Ms: number } {
  for (let i = 0; i < warmupRuns; i += 1) fn();

  const samples: number[] = [];
  for (let i = 0; i < measuredRuns; i += 1) {
    const t0 = performance.now();
    fn();
    samples.push(performance.now() - t0);
  }
  samples.sort((a, b) => a - b);

  return {
    medianMs: Number(percentile(samples, 50).toFixed(4)),
    p95Ms: Number(percentile(samples, 95).toFixed(4)),
  };
}

function runBenchmark() {
  console.log('=== Benchmark Reproducible: Lineal vs. Motor Híbrido (Mr. Patitas) ===');
  console.log(`Node ${process.version} | Plataforma: ${process.platform} (${process.arch})`);
  console.log('');

  for (const scale of SCALES) {
    const warmup = scale >= 100_000 ? 2 : 5;
    const runs = scale >= 100_000 ? 8 : scale >= 10_000 ? 15 : 30;
    const catalog = generateSyntheticCatalog(scale);
    const targetSku = `SKU${String(Math.min(scale, Math.max(9, Math.floor(scale * 0.75)))).padStart(3, '0')}`;
    const selectiveQueries = [
      { query: targetSku, category: undefined as string | undefined },
      { query: 'fique lote1', category: undefined as string | undefined },
      { query: 'antirrasguños lote1', category: 'DESCANSO' as string | undefined },
      { query: 'acero inoxidable lote1', category: undefined as string | undefined },
    ];

    const memBefore = process.memoryUsage().heapUsed;
    const buildStart = performance.now();
    const service = new SearchService(catalog, 200_000);
    const buildMs = Number((performance.now() - buildStart).toFixed(2));
    const memAfter = process.memoryUsage().heapUsed;
    const memDeltaMb = Number(((memAfter - memBefore) / (1024 * 1024)).toFixed(2));

    const linear = measureLatencies(
      () => {
        for (const q of selectiveQueries) {
          linearSearch(catalog, q.query, q.category);
        }
      },
      warmup,
      runs,
    );

    const hybrid = measureLatencies(
      () => {
        for (const q of selectiveQueries) {
          service.search(q.query, q.category ? { categories: [q.category] } : {}, {
            page: 1,
            pageSize: 20,
            useHeapTopK: true,
          });
        }
      },
      warmup,
      runs,
    );

    const speedup = hybrid.medianMs > 0 ? Number((linear.medianMs / hybrid.medianMs).toFixed(1)) : 0;

    console.log(
      `n=${String(scale).padStart(7)} | build=${String(buildMs).padStart(8)} ms | heapDelta=${String(memDeltaMb).padStart(6)} MB | Lineal med=${linear.medianMs}ms p95=${linear.p95Ms}ms | Hibrido med=${hybrid.medianMs}ms p95=${hybrid.p95Ms}ms | speedup=${speedup}x`,
    );
  }
}

runBenchmark();
