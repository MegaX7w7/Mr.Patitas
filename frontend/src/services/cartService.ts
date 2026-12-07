import { getSupabaseClient } from '../lib/supabaseClient';
import type { CartItemView, OrderSummary, Product } from '../types/product';

interface RawCartRow {
  id: string;
  product_id: string;
  quantity: number;
}

interface InitiateOrderRpcRow {
  order_id: string;
  total_cop: number;
  item_count: number;
  status: string;
  created_at: string;
}

interface CartRpcErrorLike {
  code?: string | null;
  message?: string | null;
}

export function formatCartRpcError(
  error: CartRpcErrorLike | null | undefined,
  fallback = 'No se pudo completar la operación en el carrito.',
): string {
  const code = error?.code ?? '';
  const message = (error?.message ?? '').trim();
  const normalized = message.toLowerCase();

  if (
    code === '42501' ||
    normalized.includes('permission denied') ||
    normalized.includes('jwt') ||
    normalized.includes('iniciar sesión') ||
    normalized.includes('cliente autenticado')
  ) {
    return 'Tu sesión no es válida o no tienes permisos para esta acción. Inicia sesión nuevamente para gestionar tu carrito.';
  }

  if (
    code === 'P0002' ||
    normalized.includes('inactivo') ||
    normalized.includes('no está disponible') ||
    normalized.includes('no encontrado')
  ) {
    return message || 'El producto seleccionado no se encuentra disponible o está inactivo.';
  }

  if (code === 'P0001' || normalized.includes('stock') || normalized.includes('vacío')) {
    return message || 'No hay existencias suficientes para completar la operación solicitada.';
  }

  if (code === '22023' || normalized.includes('entero positivo')) {
    return message || 'La cantidad solicitada debe ser un número entero positivo.';
  }

  return message || fallback;
}

export function computeCartTotal(items: readonly CartItemView[]): number {
  return items.reduce((sum, item) => sum + item.product.priceCop * item.quantity, 0);
}

export function validateRequestedQuantity(quantity: number, availableStock: number): string | null {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return 'La cantidad solicitada debe ser un número entero positivo.';
  }
  if (quantity > availableStock) {
    return `La cantidad solicitada (${quantity}) supera el stock disponible (${availableStock}).`;
  }
  return null;
}

export async function fetchUserCart(
  productLookup: (id: string) => Product | undefined,
): Promise<{ items: CartItemView[]; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { items: [], error: null };
  }

  const { data, error } = await supabase
    .from('cart_items')
    .select('id, product_id, quantity')
    .order('created_at', { ascending: true });

  if (error) {
    return {
      items: [],
      error: formatCartRpcError(error, 'No se pudo cargar tu carrito.'),
    };
  }

  const items: CartItemView[] = [];
  for (const row of (data ?? []) as RawCartRow[]) {
    const product = productLookup(row.product_id);
    if (!product) continue;
    items.push({
      id: row.id,
      productId: row.product_id,
      quantity: row.quantity,
      product,
      subtotalCop: product.priceCop * row.quantity,
    });
  }

  return { items, error: null };
}

export async function upsertCartQuantity(
  productId: string,
  quantity: number,
  availableStock: number,
): Promise<{ error: string | null }> {
  if (!productId.trim()) {
    return { error: 'Debe indicar un producto válido.' };
  }

  const localValidation = validateRequestedQuantity(quantity, availableStock);
  if (localValidation) {
    return { error: localValidation };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      error: 'El carrito está disponible únicamente en la versión en línea.',
    };
  }

  const { error } = await supabase.rpc('upsert_cart_item', {
    p_product_id: productId,
    p_quantity: quantity,
  });

  return { error: error ? formatCartRpcError(error) : null };
}

export async function removeCartItem(productId: string): Promise<{ error: string | null }> {
  if (!productId.trim()) {
    return { error: 'Debe indicar un producto válido para retirar del carrito.' };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: 'Esta acción está disponible únicamente en la versión en línea.' };
  }

  const { error } = await supabase.rpc('remove_cart_item', {
    p_product_id: productId,
  });
  return { error: error ? formatCartRpcError(error) : null };
}

export async function initiateOrderFromCart(): Promise<{
  order: OrderSummary | null;
  error: string | null;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      order: null,
      error: 'Para hacer un pedido necesitas iniciar sesión en la versión en línea.',
    };
  }

  const { data, error } = await supabase.rpc('initiate_order_from_cart');
  if (error) {
    return { order: null, error: formatCartRpcError(error) };
  }

  const row = (Array.isArray(data) ? data[0] : data) as InitiateOrderRpcRow | undefined;
  if (!row) {
    return { order: null, error: 'No se recibió confirmación del pedido.' };
  }

  return {
    order: {
      orderId: row.order_id,
      totalCop: row.total_cop,
      itemCount: row.item_count,
      status: row.status,
      createdAt: row.created_at,
    },
    error: null,
  };
}
