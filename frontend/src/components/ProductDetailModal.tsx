import { useEffect, useState } from 'react';
import { resolveProductImage } from '../assets/images';
import { formatCop, formatSpeciesLabel, getSpeciesBadgeClass } from '../lib/format';
import { validateRequestedQuantity } from '../services/cartService';
import type { Product, RecommendationItem } from '../types/product';

interface ProductDetailModalProps {
  product: Product | null;
  recommendations: readonly RecommendationItem[];
  isOfflineDemo: boolean;
  isAuthenticated: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => Promise<string | null>;
  onRequireAuth: () => void;
}

export function ProductDetailModal({
  product,
  recommendations,
  isOfflineDemo,
  isAuthenticated,
  onClose,
  onSelectProduct,
  onAddToCart,
  onRequireAuth,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null,
  );

  useEffect(() => {
    setQuantity(1);
    setFeedback(null);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const subtotal = product.priceCop * Math.max(0, quantity);

  async function handleAdd() {
    if (!product) return;
    if (isOfflineDemo) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (!product.isActive) {
      setFeedback({ type: 'error', message: 'El producto seleccionado no está disponible.' });
      return;
    }

    const validationError = validateRequestedQuantity(quantity, product.stock);
    if (validationError) {
      setFeedback({ type: 'error', message: validationError });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    const error = await onAddToCart(product, quantity);
    setSubmitting(false);

    if (error) {
      setFeedback({ type: 'error', message: error });
    } else {
      setFeedback({
        type: 'success',
        message: `Se registró ${quantity} unidad(es) de ${product.sku} en tu carrito.`,
      });
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/55 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-stone-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white/95 px-6 py-4 backdrop-blur">
          <span className="rounded-md bg-stone-100 px-2.5 py-1 font-mono text-xs font-bold text-stone-700">
            {product.sku}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de producto"
            className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            Cerrar
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
              <img
                src={resolveProductImage(product.imageKey, product.sku)}
                alt={product.imageAlt}
                className="aspect-[10/7] w-full rounded-xl object-contain"
              />
            </div>
          </div>

          <div className="md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getSpeciesBadgeClass(product.species)}`}
              >
                {formatSpeciesLabel(product.species)}
              </span>
              <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-700">
                {product.category}
              </span>
            </div>

            <h2
              id="product-detail-title"
              className="mt-3 text-2xl font-extrabold tracking-tight text-brand-secondary"
            >
              {product.displayName}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-stone-700">
              {product.normalizedCharacteristics}
            </p>

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-stone-200 bg-surface-canvas p-4 text-xs">
              <div>
                <dt className="font-medium text-stone-500">Precio</dt>
                <dd className="mt-1 text-xl font-extrabold text-stone-900">
                  {formatCop(product.priceCop)}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-stone-500">Disponibilidad</dt>
                <dd className="mt-1 text-xl font-extrabold text-emerald-800">
                  {product.stock} unidades
                </dd>
              </div>
              {product.materials.length > 0 && (
                <div>
                  <dt className="font-medium text-stone-500">Materiales</dt>
                  <dd className="mt-1 font-semibold text-stone-800">
                    {product.materials.join(', ')}
                  </dd>
                </div>
              )}
              {product.attributes.length > 0 && (
                <div>
                  <dt className="font-medium text-stone-500">Características</dt>
                  <dd className="mt-1 font-semibold text-stone-800">
                    {product.attributes.join(', ')}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-5 rounded-2xl border border-stone-200 p-4">
              {isOfflineDemo ? (
                <p className="text-xs leading-relaxed text-amber-900">
                  <strong>Modo sin conexión:</strong> puedes explorar el catálogo y ver los detalles
                  de cada producto. Para agregar al carrito y hacer pedidos, abre la tienda en línea.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <label
                        htmlFor="detail-qty"
                        className="block text-xs font-semibold text-stone-700"
                      >
                        Cantidad (máximo {product.stock})
                      </label>
                      <input
                        id="detail-qty"
                        type="number"
                        min={1}
                        max={product.stock}
                        step={1}
                        value={quantity}
                        onChange={(event) => {
                          setQuantity(Number(event.target.value));
                          setFeedback(null);
                        }}
                        className="mt-1 w-28 rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
                      />
                    </div>

                    <div className="text-right">
                      <span className="block text-xs font-medium text-stone-500">
                        Subtotal estimado
                      </span>
                      <span className="text-lg font-extrabold text-brand-secondary">
                        {formatCop(subtotal)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting || product.stock <= 0 || !product.isActive}
                    onClick={handleAdd}
                    className="mt-4 w-full rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:bg-stone-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
                  >
                    {submitting
                      ? 'Agregando...'
                      : isAuthenticated
                        ? 'Agregar al carrito'
                        : 'Iniciar sesión para agregar al carrito'}
                  </button>

                  {feedback && (
                    <p
                      role={feedback.type === 'error' ? 'alert' : 'status'}
                      className={`mt-3 rounded-xl px-3 py-2 text-xs font-medium ${
                        feedback.type === 'error'
                          ? 'bg-rose-50 text-rose-800'
                          : 'bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {feedback.message}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {recommendations.length > 0 && (
          <section
            aria-label="Productos relacionados"
            className="border-t border-stone-200 bg-surface-canvas p-6"
          >
            <h3 className="text-sm font-bold text-brand-secondary">También te puede interesar</h3>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recommendations.map((rec) => (
                <button
                  key={rec.product.id}
                  type="button"
                  onClick={() => onSelectProduct(rec.product)}
                  className="flex flex-col rounded-2xl border border-stone-200 bg-white p-3 text-left transition hover:border-brand-primary/50 hover:shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                >
                  <span className="font-mono text-[10px] font-bold text-stone-500">
                    {rec.product.sku}
                  </span>
                  <p className="mt-1.5 line-clamp-2 text-xs font-bold text-brand-secondary">
                    {rec.product.displayName}
                  </p>
                  <p className="mt-1 text-xs font-extrabold text-stone-900">
                    {formatCop(rec.product.priceCop)}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
