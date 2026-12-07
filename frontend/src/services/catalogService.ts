import { CATALOG_PRODUCTS } from '../data/catalogProducts';
import { getAppEnv } from '../lib/env';
import { getSupabaseClient } from '../lib/supabaseClient';
import type { Product, ProductSpecies, SearchFilters, SearchResponse } from '../types/product';

interface SupabaseProductRow {
  id: string;
  sku: string;
  display_name: string;
  name_is_proposed: boolean;
  category: string;
  category_source: string;
  species: ProductSpecies;
  species_evidence: string;
  source_characteristics: string;
  normalized_characteristics: string;
  materials: string[] | null;
  attributes: string[] | null;
  tags: string[] | null;
  price_cop: number;
  currency_code: string;
  currency_is_assumed: boolean;
  stock: number;
  image_key: string;
  image_alt: string;
  image_is_illustrative: boolean;
  is_active: boolean;
}

export interface CatalogLoadResult {
  products: Product[];
  totalCatalogCount: number;
  source: 'supabase' | 'offline_embedded' | 'fallback_snapshot';
  warning: string | null;
}

export interface ServerSearchRpcParams {
  p_query: string;
  p_category: string | null;
  p_species: ProductSpecies | null;
  p_min_price: number | null;
  p_max_price: number | null;
  p_in_stock_only: boolean;
  p_limit: number;
  p_offset: number;
}

let lastValidSnapshot: Product[] = CATALOG_PRODUCTS;

function mapRowToProduct(row: SupabaseProductRow): Product {
  return {
    id: row.id,
    sku: row.sku,
    displayName: row.display_name,
    nameIsProposed: row.name_is_proposed,
    category: row.category,
    categorySource: row.category_source,
    species: row.species,
    speciesEvidence: row.species_evidence ?? '',
    sourceCharacteristics: row.source_characteristics,
    normalizedCharacteristics: row.normalized_characteristics,
    materials: row.materials ?? [],
    attributes: row.attributes ?? [],
    tags: row.tags ?? [],
    priceCop: row.price_cop,
    currencyCode: 'COP',
    currencyIsAssumed: row.currency_is_assumed,
    stock: row.stock,
    imageKey: row.image_key,
    imageAlt: row.image_alt,
    imageIsIllustrative: row.image_is_illustrative,
    isActive: row.is_active,
  };
}

export function buildServerSearchParams(
  rawQuery: string,
  filters: SearchFilters = {},
  options: { page?: number; pageSize?: number } = {},
): ServerSearchRpcParams {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const singleCategory =
    filters.categories && filters.categories.length === 1 ? filters.categories[0] : null;
  const singleSpecies =
    filters.species && filters.species.length === 1 ? filters.species[0] : null;

  return {
    p_query: rawQuery.trim(),
    p_category: singleCategory,
    p_species: singleSpecies,
    p_min_price:
      filters.minPriceCop !== undefined && filters.minPriceCop !== null
        ? Math.max(0, Math.round(filters.minPriceCop))
        : null,
    p_max_price:
      filters.maxPriceCop !== undefined && filters.maxPriceCop !== null
        ? Math.max(0, Math.round(filters.maxPriceCop))
        : null,
    p_in_stock_only: Boolean(filters.inStockOnly),
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize,
  };
}

export async function searchProductsOnServer(
  rawQuery: string,
  filters: SearchFilters = {},
  options: { page?: number; pageSize?: number } = {},
): Promise<{ response: SearchResponse | null; error: string | null }> {
  const env = getAppEnv();
  if (env.isOfflineDemo) {
    return { response: null, error: null };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { response: null, error: 'Servicio no disponible.' };
  }

  const params = buildServerSearchParams(rawQuery, filters, options);
  const { data, error } = await supabase.rpc('search_products_server', params);

  if (error) {
    return { response: null, error: error.message };
  }

  const mapped = ((data ?? []) as SupabaseProductRow[]).map(mapRowToProduct);
  const filtered = mapped.filter((p) => {
    if (filters.categories && filters.categories.length > 1 && !filters.categories.includes(p.category)) {
      return false;
    }
    if (filters.species && filters.species.length > 1) {
      const speciesMatch = filters.species.some(
        (sp) => p.species === sp || ((sp === 'DOG' || sp === 'CAT') && p.species === 'BOTH'),
      );
      if (!speciesMatch) return false;
    }
    if (filters.materials && filters.materials.length > 0) {
      const matMatch = filters.materials.some((m) =>
        p.materials.some((pm) => pm.toLowerCase() === m.toLowerCase()),
      );
      if (!matMatch) return false;
    }
    return true;
  });

  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));

  return {
    response: {
      items: filtered.map((product) => ({
        product,
        score: 100,
        matchReasons: ['Coincidencia en catálogo'],
        matchedFields: [],
      })),
      totalCandidates: filtered.length,
      totalMatches: filtered.length,
      page,
      pageSize,
      appliedPolicy: rawQuery.trim() ? 'AND' : 'FILTER_ONLY',
      normalizedQuery: rawQuery.trim().toLowerCase(),
    },
    error: null,
  };
}

export async function loadCatalogProducts(): Promise<CatalogLoadResult> {
  const env = getAppEnv();

  if (env.isOfflineDemo) {
    lastValidSnapshot = CATALOG_PRODUCTS;
    return {
      products: CATALOG_PRODUCTS,
      totalCatalogCount: CATALOG_PRODUCTS.length,
      source: 'offline_embedded',
      warning: null,
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      products: lastValidSnapshot,
      totalCatalogCount: lastValidSnapshot.length,
      source: 'fallback_snapshot',
      warning: null,
    };
  }

  try {
    const { data, count, error } = await supabase
      .from('products')
      .select(
        'id, sku, display_name, name_is_proposed, category, category_source, species, species_evidence, source_characteristics, normalized_characteristics, materials, attributes, tags, price_cop, currency_code, currency_is_assumed, stock, image_key, image_alt, image_is_illustrative, is_active',
        { count: 'exact' },
      )
      .eq('is_active', true)
      .order('sku', { ascending: true })
      .limit(env.searchMemoryThreshold);

    if (error) {
      throw new Error(error.message);
    }

    if (!data || data.length === 0) {
      return {
        products: lastValidSnapshot,
        totalCatalogCount: lastValidSnapshot.length,
        source: 'fallback_snapshot',
        warning: null,
      };
    }

    const mapped = (data as SupabaseProductRow[]).map(mapRowToProduct);
    lastValidSnapshot = mapped;
    return {
      products: mapped,
      totalCatalogCount: count ?? mapped.length,
      source: 'supabase',
      warning: null,
    };
  } catch {
    return {
      products: lastValidSnapshot,
      totalCatalogCount: lastValidSnapshot.length,
      source: 'fallback_snapshot',
      warning: 'Mostrando el catálogo guardado mientras se restablece la conexión.',
    };
  }
}
