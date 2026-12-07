import { resolveProductImage } from '../assets/images';
import { formatCop, formatSpeciesLabel, getSpeciesBadgeClass } from '../lib/format';
import type { Product } from '../types/product';

interface ProductCardProps {
  product: Product;
  isOfflineDemo: boolean;
  isAuthenticated: boolean;
  onSelectProduct: (product: Product) => void;
  onQuickAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  isOfflineDemo,
  isAuthenticated,
  onSelectProduct,
  onQuickAddToCart,
}: ProductCardProps) {
  const imageSrc = resolveProductImage(product.imageKey, product.sku);
  const outOfStock = product.stock <= 0 || !product.isActive;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        aria-label={`Ver detalle de ${product.displayName}`}
        className="group relative block w-full bg-stone-50 p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
      >
        <img
          src={imageSrc}
          alt={product.imageAlt}
          className="aspect-[10/7] w-full rounded-xl object-contain transition group-hover:scale-[1.02]"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getSpeciesBadgeClass(product.species)}`}
          >
            {formatSpeciesLabel(product.species)}
          </span>
          <span className="inline-flex items-center rounded-full bg-stone-200/80 px-2.5 py-0.5 text-xs font-medium text-stone-700">
            {product.category}
          </span>
        </div>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold leading-snug text-brand-secondary">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-left transition hover:text-brand-primary focus:outline-none focus-visible:underline"
            >
              {product.displayName}
            </button>
          </h3>
          <span className="shrink-0 rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-600">
            {product.sku}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone-600">
          {product.normalizedCharacteristics}
        </p>

        {(product.materials.length > 0 || product.attributes.length > 0) && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Características del producto">
            {product.materials.map((mat) => (
              <li
                key={`m-${mat}`}
                className="rounded-lg border border-teal-200 bg-teal-50/70 px-2 py-0.5 text-[11px] font-medium text-teal-900"
              >
                {mat}
              </li>
            ))}
            {product.attributes.slice(0, 2).map((attr) => (
              <li
                key={`a-${attr}`}
                className="rounded-lg border border-stone-200 bg-surface-canvas px-2 py-0.5 text-[11px] font-medium text-stone-700"
              >
                {attr}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto border-t border-stone-100 pt-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="block text-[10px] font-medium tracking-wide text-stone-500 uppercase">
                Precio
              </span>
              <span className="text-lg font-extrabold text-stone-900">
                {formatCop(product.priceCop)}
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                outOfStock
                  ? 'bg-rose-50 text-rose-800'
                  : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${outOfStock ? 'bg-rose-600' : 'bg-emerald-600'}`}
                aria-hidden="true"
              />
              {outOfStock ? 'Agotado' : `Disponibles: ${product.stock}`}
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-brand-secondary transition hover:border-brand-secondary hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Ver detalle
            </button>

            <button
              type="button"
              disabled={outOfStock || isOfflineDemo}
              onClick={() => onQuickAddToCart(product)}
              title={
                isOfflineDemo
                  ? 'Disponible en la versión en línea'
                  : isAuthenticated
                    ? 'Agregar 1 unidad al carrito'
                    : 'Inicia sesión para agregar al carrito'
              }
              className="rounded-xl bg-brand-primary px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              {isOfflineDemo ? 'Solo en línea' : outOfStock ? 'Sin stock' : 'Agregar'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
