export type ProductSpecies = 'DOG' | 'CAT' | 'BOTH' | 'UNSPECIFIED';

export type CategoryIconName = 'bowl' | 'bed' | 'toy' | 'wellness' | 'tag';

export type SearchField =
  | 'sku'
  | 'name'
  | 'category'
  | 'species'
  | 'materials'
  | 'attributes'
  | 'characteristics'
  | 'tags';

export interface Product {
  id: string;
  sku: string;
  displayName: string;
  nameIsProposed: boolean;
  category: string;
  categorySource: string;
  species: ProductSpecies;
  speciesEvidence: string;
  sourceCharacteristics: string;
  normalizedCharacteristics: string;
  materials: string[];
  attributes: string[];
  tags: string[];
  priceCop: number;
  currencyCode: 'COP';
  currencyIsAssumed: boolean;
  stock: number;
  imageKey: string;
  imageAlt: string;
  imageIsIllustrative: boolean;
  isActive: boolean;
}

export interface VisualCategory {
  name: string;
  label: string;
  description: string;
  icon: CategoryIconName;
  accentClass: string;
}

export interface NavLinkItem {
  href: string;
  label: string;
}

export interface SearchFilters {
  categories?: string[];
  species?: ProductSpecies[];
  materials?: string[];
  minPriceCop?: number | null;
  maxPriceCop?: number | null;
  inStockOnly?: boolean;
  queryTokenPolicy?: 'AND_WITH_OR_FALLBACK' | 'AND' | 'OR';
}

export interface SearchResultItem {
  product: Product;
  score: number;
  matchReasons: string[];
  matchedFields: SearchField[];
}

export interface SearchResponse {
  items: SearchResultItem[];
  totalCandidates: number;
  totalMatches: number;
  page: number;
  pageSize: number;
  appliedPolicy: 'SKU_DIRECT' | 'AND' | 'OR_FALLBACK' | 'OR' | 'FILTER_ONLY';
  normalizedQuery: string;
}

export interface SuggestionItem {
  text: string;
  normalized: string;
  kind: 'sku' | 'name' | 'material' | 'category' | 'term';
  frequency: number;
}

export interface RecommendationItem {
  product: Product;
  score: number;
  reasons: string[];
  relationType: 'similar' | 'complementary';
}

export interface CartItemView {
  id: string;
  productId: string;
  quantity: number;
  product: Product;
  subtotalCop: number;
}

export interface OrderSummary {
  orderId: string;
  totalCop: number;
  itemCount: number;
  status: string;
  createdAt: string;
}

export interface AuthUserView {
  id: string;
  email: string;
  fullName: string;
}
