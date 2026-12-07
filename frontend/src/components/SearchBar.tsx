import { useEffect, useId, useRef, useState } from 'react';
import type { SuggestionItem } from '../types/product';

interface SearchBarProps {
  query: string;
  suggestions: readonly SuggestionItem[];
  isSearching: boolean;
  onQueryChange: (value: string) => void;
  onSelectSuggestion: (text: string) => void;
}

const KIND_LABELS: Record<SuggestionItem['kind'], string> = {
  sku: 'SKU',
  name: 'Producto',
  material: 'Material',
  category: 'Categoría',
  term: 'Término',
};

const QUICK_EXAMPLES = [
  'rascador',
  'fique',
  'acero inoxidable',
  'memory foam',
  'caucho',
  'cama',
  'galletas',
  'SKU009',
];

export function SearchBar({
  query,
  suggestions,
  isSearching,
  onQueryChange,
  onSelectSuggestion,
}: SearchBarProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const showDropdown = open && query.trim().length > 0 && suggestions.length > 0;

  useEffect(() => {
    setActiveIndex(-1);
  }, [suggestions]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown) {
      if (event.key === 'Escape' && query) {
        onQueryChange('');
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      const chosen = suggestions[activeIndex];
      if (chosen) {
        onSelectSuggestion(chosen.text);
        setOpen(false);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor="mr-patitas-search" className="block text-xs font-semibold text-stone-700">
        Buscar productos
      </label>

      <div className="relative mt-1.5">
        <span
          className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-stone-400"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            />
          </svg>
        </span>

        <input
          id="mr-patitas-search"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onQueryChange(event.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Buscar por nombre, material, categoría o código..."
          className="w-full rounded-2xl border border-stone-300 bg-white py-3 pr-24 pl-11 text-sm text-stone-900 shadow-xs transition placeholder:text-stone-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
        />

        <div className="absolute inset-y-0 right-2 flex items-center gap-1.5">
          {isSearching && (
            <span className="text-xs font-medium text-stone-400" role="status">
              Buscando...
            </span>
          )}
          {query && (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                setOpen(false);
              }}
              aria-label="Limpiar búsqueda"
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Sugerencias de búsqueda"
          className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-stone-100 bg-surface-canvas px-4 py-2">
            <span className="text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
              Sugerencias
            </span>
          </div>
          <ul className="divide-y divide-stone-100">
            {suggestions.map((suggestion, index) => {
              const isActive = index === activeIndex;
              return (
                <li
                  key={`${suggestion.kind}-${suggestion.normalized}`}
                  id={`${listboxId}-opt-${index}`}
                  role="option"
                  aria-selected={isActive}
                >
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      onSelectSuggestion(suggestion.text);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition ${
                      isActive
                        ? 'bg-amber-50 text-brand-secondary'
                        : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <span className="font-medium">{suggestion.text}</span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600">
                      {KIND_LABELS[suggestion.kind]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-stone-500">Búsquedas populares:</span>
        {QUICK_EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              onSelectSuggestion(example);
              setOpen(false);
            }}
            className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-xs font-medium text-stone-600 transition hover:border-brand-primary/50 hover:text-brand-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
