import { formatSpeciesLabel } from '../lib/format';
import type { AvailableFacets } from '../search/SearchService';
import type { ProductSpecies, SearchFilters } from '../types/product';

interface FilterPanelProps {
  facets: AvailableFacets;
  filters: SearchFilters;
  hasActiveFilters: boolean;
  onChangeFilters: (next: SearchFilters) => void;
  onResetFilters: () => void;
}

export function FilterPanel({
  facets,
  filters,
  hasActiveFilters,
  onChangeFilters,
  onResetFilters,
}: FilterPanelProps) {
  const selectedCategories = filters.categories ?? [];
  const selectedSpecies = filters.species ?? [];
  const selectedMaterials = filters.materials ?? [];

  function toggleValue<T extends string>(current: readonly T[], value: T): T[] {
    return current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  }

  return (
    <aside
      aria-label="Filtros de búsqueda avanzada"
      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <h3 className="text-sm font-bold text-brand-secondary">Filtros</h3>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="rounded-lg border border-stone-300 bg-surface-canvas px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-brand-primary hover:text-brand-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs font-semibold text-stone-700">Categoría</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {facets.categories.map((cat) => {
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChangeFilters({
                      ...filters,
                      categories: toggleValue(selectedCategories, cat),
                    })
                  }
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                    active
                      ? 'border-brand-secondary bg-brand-secondary text-white'
                      : 'border-stone-200 bg-surface-canvas text-stone-700 hover:border-brand-secondary/50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-stone-700">Mascota</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {facets.species.map((sp: ProductSpecies) => {
              const active = selectedSpecies.includes(sp);
              return (
                <button
                  key={sp}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChangeFilters({
                      ...filters,
                      species: toggleValue(selectedSpecies, sp),
                    })
                  }
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                    active
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-stone-200 bg-surface-canvas text-stone-700 hover:border-brand-primary/50'
                  }`}
                >
                  {formatSpeciesLabel(sp)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-stone-700">Precio</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="min-price" className="sr-only">
                Precio mínimo COP
              </label>
              <input
                id="min-price"
                type="number"
                min={0}
                step={1000}
                placeholder={`Mín ${facets.minPriceCop}`}
                value={filters.minPriceCop ?? ''}
                onChange={(event) => {
                  const val = event.target.value.trim();
                  onChangeFilters({
                    ...filters,
                    minPriceCop: val === '' ? null : Math.max(0, Number(val)),
                  });
                }}
                className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>
            <div>
              <label htmlFor="max-price" className="sr-only">
                Precio máximo COP
              </label>
              <input
                id="max-price"
                type="number"
                min={0}
                step={1000}
                placeholder={`Máx ${facets.maxPriceCop}`}
                value={filters.maxPriceCop ?? ''}
                onChange={(event) => {
                  const val = event.target.value.trim();
                  onChangeFilters({
                    ...filters,
                    maxPriceCop: val === '' ? null : Math.max(0, Number(val)),
                  });
                }}
                className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>
          </div>
          <label className="mt-2.5 inline-flex items-center gap-2 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={Boolean(filters.inStockOnly)}
              onChange={(event) =>
                onChangeFilters({
                  ...filters,
                  inStockOnly: event.target.checked,
                })
              }
              className="h-4 w-4 rounded border-stone-300 text-brand-primary focus:ring-brand-primary"
            />
            Solo productos con stock disponible
          </label>
        </div>

        <div>
          <label htmlFor="token-policy" className="block text-xs font-semibold text-stone-700">
            Coincidencia
          </label>
          <select
            id="token-policy"
            value={filters.queryTokenPolicy ?? 'AND_WITH_OR_FALLBACK'}
            onChange={(event) =>
              onChangeFilters({
                ...filters,
                queryTokenPolicy: event.target.value as SearchFilters['queryTokenPolicy'],
              })
            }
            className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          >
            <option value="AND_WITH_OR_FALLBACK">Automática</option>
            <option value="AND">Todas las palabras</option>
            <option value="OR">Cualquier palabra</option>
          </select>
        </div>
      </div>

      {facets.materials.length > 0 && (
        <div className="mt-4 border-t border-stone-100 pt-3">
          <p className="text-xs font-semibold text-stone-700">Material</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {facets.materials.map((material) => {
              const active = selectedMaterials.includes(material);
              return (
                <button
                  key={material}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChangeFilters({
                      ...filters,
                      materials: toggleValue(selectedMaterials, material),
                    })
                  }
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                    active
                      ? 'border-brand-secondary bg-teal-50 font-semibold text-brand-secondary'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                  }`}
                >
                  {material}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
