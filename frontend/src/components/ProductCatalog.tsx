import type { AvailableFacets } from '../search/SearchService';
import type {
  Product,
  SearchFilters,
  SearchResponse,
  SuggestionItem,
} from '../types/product';
import { FilterPanel } from './FilterPanel';
import { ProductCard } from './ProductCard';
import { SearchBar } from './SearchBar';

interface ProductCatalogProps {
  loading: boolean;
  warning: string | null;
  query: string;
  suggestions: readonly SuggestionItem[];
  isSearching: boolean;
  facets: AvailableFacets;
  filters: SearchFilters;
  hasActiveFilters: boolean;
  searchResponse: SearchResponse;
  isOfflineDemo: boolean;
  isAuthenticated: boolean;
  onQueryChange: (value: string) => void;
  onSelectSuggestion: (text: string) => void;
  onChangeFilters: (next: SearchFilters) => void;
  onResetFilters: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAddToCart: (product: Product) => void;
}

export function ProductCatalog({
  loading,
  warning,
  query,
  suggestions,
  isSearching,
  facets,
  filters,
  hasActiveFilters,
  searchResponse,
  isOfflineDemo,
  isAuthenticated,
  onQueryChange,
  onSelectSuggestion,
  onChangeFilters,
  onResetFilters,
  onSelectProduct,
  onQuickAddToCart,
}: ProductCatalogProps) {
  return (
    <section
      id="catalogo"
      className="border-t border-stone-200/80 bg-surface-muted/70 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brand-primary uppercase">
              Nuestros productos
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-brand-secondary sm:text-3xl">
              Catálogo Mr. Patitas
            </h2>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="inline-flex flex-wrap items-center gap-2 self-start rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 md:self-auto"
          >
            <span className="h-2 w-2 rounded-full bg-brand-secondary" aria-hidden="true" />
            <span>
              {searchResponse.items.length}{' '}
              {searchResponse.items.length === 1 ? 'producto' : 'productos'}
            </span>
          </div>
        </div>

        {warning && (
          <div
            role="note"
            className="rounded-2xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950"
          >
            {warning}
          </div>
        )}

        <SearchBar
          query={query}
          suggestions={suggestions}
          isSearching={isSearching}
          onQueryChange={onQueryChange}
          onSelectSuggestion={onSelectSuggestion}
        />

        <FilterPanel
          facets={facets}
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          onChangeFilters={onChangeFilters}
          onResetFilters={onResetFilters}
        />

        {loading ? (
          <div
            role="status"
            className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500"
          >
            Cargando productos...
          </div>
        ) : searchResponse.items.length === 0 ? (
          <div
            role="status"
            className="rounded-2xl border border-stone-200 bg-white p-10 text-center"
          >
            <p className="text-base font-bold text-brand-secondary">
              No encontramos productos con esos filtros
            </p>
            <p className="mt-1.5 text-sm text-stone-600">
              Intenta con otra palabra o limpia los filtros para ver todo el catálogo.
            </p>
            {(hasActiveFilters || query.trim()) && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-4 rounded-xl bg-brand-primary px-4 py-2 text-xs font-semibold text-white hover:bg-brand-primary-hover"
              >
                Limpiar búsqueda y filtros
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {searchResponse.items.map((result) => (
              <ProductCard
                key={result.product.id}
                product={result.product}
                isOfflineDemo={isOfflineDemo}
                isAuthenticated={isAuthenticated}
                onSelectProduct={onSelectProduct}
                onQuickAddToCart={onQuickAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
