import { useEffect, useState } from 'react';
import { formatCop } from '../lib/format';
import { computeCartTotal } from '../services/cartService';
import type { AuthUserView, CartItemView, OrderSummary } from '../types/product';

interface CartDrawerProps {
  open: boolean;
  user: AuthUserView | null;
  items: readonly CartItemView[];
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onOpenAuth: () => void;
  onUpdateQuantity: (productId: string, nextQty: number, stock: number) => Promise<string | null>;
  onRemoveItem: (productId: string) => Promise<string | null>;
  onInitiateOrder: () => Promise<{ order: OrderSummary | null; error: string | null }>;
}

export function CartDrawer({
  open,
  user,
  items,
  loading,
  error,
  onClose,
  onOpenAuth,
  onUpdateQuantity,
  onRemoveItem,
  onInitiateOrder,
}: CartDrawerProps) {
  const [actionError, setActionError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState<OrderSummary | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const total = computeCartTotal(items);

  async function handleOrder() {
    if (!user) {
      onOpenAuth();
      return;
    }
    setActionError(null);
    setSubmittingOrder(true);
    const result = await onInitiateOrder();
    setSubmittingOrder(false);

    if (result.error) {
      setActionError(result.error);
    } else if (result.order) {
      setOrderConfirmation(result.order);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-stone-900/50 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 id="cart-drawer-title" className="text-lg font-bold text-brand-secondary">
            Carrito de compras
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100"
          >
            Cerrar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!user ? (
            <div className="rounded-2xl border border-stone-200 bg-surface-canvas p-5 text-center">
              <p className="text-sm font-semibold text-brand-secondary">
                Inicia sesión para gestionar tu carrito
              </p>
              <p className="mt-1.5 text-xs text-stone-600">
                Inicia sesión o crea una cuenta para guardar tus productos y hacer pedidos.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="mt-4 rounded-xl bg-brand-primary px-4 py-2 text-xs font-semibold text-white hover:bg-brand-primary-hover"
              >
                Iniciar sesión / Registrarse
              </button>
            </div>
          ) : loading ? (
            <p className="text-sm text-stone-500" role="status">
              Cargando tu carrito...
            </p>
          ) : items.length === 0 ? (
            <div className="space-y-4">
              <p className="rounded-2xl border border-stone-200 bg-surface-canvas p-5 text-center text-sm text-stone-600">
                Tu carrito está vacío. Selecciona artículos del catálogo para agregarlos.
              </p>

              {orderConfirmation && (
                <div
                  role="status"
                  className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950"
                >
                  <p className="font-bold">Pedido iniciado correctamente</p>
                  <p className="mt-1">
                    Referencia: <span className="font-mono">{orderConfirmation.orderId}</span>
                  </p>
                  <p className="mt-0.5">
                    Artículos: {orderConfirmation.itemCount} · Total:{' '}
                    <strong>{formatCop(orderConfirmation.totalCop)}</strong>
                  </p>
                  <p className="mt-1.5 text-[11px] text-emerald-900">
                    Hemos registrado tu pedido correctamente.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl border border-stone-200 bg-surface-canvas p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] font-bold text-stone-500">
                        {item.product.sku}
                      </span>
                      <h3 className="text-sm font-bold text-brand-secondary">
                        {item.product.displayName}
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-600">
                        Precio unitario: {formatCop(item.product.priceCop)} · Stock:{' '}
                        {item.product.stock}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        setActionError(null);
                        const err = await onRemoveItem(item.productId);
                        if (err) setActionError(err);
                      }}
                      className="text-xs font-semibold text-rose-700 hover:underline"
                    >
                      Retirar
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Disminuir cantidad de ${item.product.displayName}`}
                        disabled={item.quantity <= 1}
                        onClick={async () => {
                          setActionError(null);
                          const err = await onUpdateQuantity(
                            item.productId,
                            item.quantity - 1,
                            item.product.stock,
                          );
                          if (err) setActionError(err);
                        }}
                        className="h-7 w-7 rounded-lg border border-stone-300 bg-white text-sm font-bold text-stone-700 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="min-w-[2rem] text-center text-sm font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Aumentar cantidad de ${item.product.displayName}`}
                        disabled={item.quantity >= item.product.stock}
                        onClick={async () => {
                          setActionError(null);
                          const err = await onUpdateQuantity(
                            item.productId,
                            item.quantity + 1,
                            item.product.stock,
                          );
                          if (err) setActionError(err);
                        }}
                        className="h-7 w-7 rounded-lg border border-stone-300 bg-white text-sm font-bold text-stone-700 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-sm font-extrabold text-stone-900">
                      {formatCop(item.subtotalCop)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {(error || actionError) && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
            >
              {actionError || error}
            </p>
          )}
        </div>

        {user && items.length > 0 && (
          <div className="border-t border-stone-200 bg-surface-canvas p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-stone-700">Total</span>
              <span className="text-xl font-extrabold text-brand-secondary">
                {formatCop(total)}
              </span>
            </div>
            <button
              type="button"
              disabled={submittingOrder}
              onClick={handleOrder}
              className="mt-4 w-full rounded-xl bg-brand-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-primary-hover disabled:bg-stone-300"
            >
              {submittingOrder ? 'Procesando pedido...' : 'Iniciar pedido'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
