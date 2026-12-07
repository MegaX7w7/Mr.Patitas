import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOG_PRODUCTS } from '../../frontend/src/data/catalogProducts';
import {
  computeCartTotal,
  fetchUserCart,
  formatCartRpcError,
  initiateOrderFromCart,
  removeCartItem,
  upsertCartQuantity,
  validateRequestedQuantity,
} from '../../frontend/src/services/cartService';

const mockGetSupabaseClient = vi.fn();

vi.mock('../../frontend/src/lib/supabaseClient', () => ({
  getSupabaseClient: () => mockGetSupabaseClient(),
}));

describe('cartService (pruebas unitarias locales de contrato RPC, RLS SELECT y manejo de errores)', () => {
  const sku001 = CATALOG_PRODUCTS[0];
  const sku002 = CATALOG_PRODUCTS[1];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('agrega un producto y actualiza su cantidad exclusivamente mediante RPC upsert_cart_item', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { id: 'c1', product_id: sku001.id, quantity: 2 }, error: null });
    const from = vi.fn();
    mockGetSupabaseClient.mockReturnValue({ rpc, from });

    const addRes = await upsertCartQuantity(sku001.id, 2, sku001.stock);
    expect(addRes.error).toBeNull();
    expect(rpc).toHaveBeenNthCalledWith(1, 'upsert_cart_item', {
      p_product_id: sku001.id,
      p_quantity: 2,
    });

    const updateRes = await upsertCartQuantity(sku001.id, 5, sku001.stock);
    expect(updateRes.error).toBeNull();
    expect(rpc).toHaveBeenNthCalledWith(2, 'upsert_cart_item', {
      p_product_id: sku001.id,
      p_quantity: 5,
    });
    expect(from).not.toHaveBeenCalled();
  });

  it('retira un producto exclusivamente mediante RPC remove_cart_item sin usar DELETE directo', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    const from = vi.fn();
    mockGetSupabaseClient.mockReturnValue({ rpc, from });

    const res = await removeCartItem(sku001.id);
    expect(res.error).toBeNull();
    expect(rpc).toHaveBeenCalledWith('remove_cart_item', {
      p_product_id: sku001.id,
    });
    expect(from).not.toHaveBeenCalled();
  });

  it('lee el carrito mediante SELECT sobre cart_items respetando RLS y calcula subtotales desde el catálogo', async () => {
    const order = vi.fn().mockResolvedValue({
      data: [
        { id: 'row-1', product_id: sku001.id, quantity: 2 },
        { id: 'row-2', product_id: sku002.id, quantity: 1 },
      ],
      error: null,
    });
    const select = vi.fn().mockReturnValue({ order });
    const insert = vi.fn();
    const update = vi.fn();
    const del = vi.fn();
    const from = vi.fn().mockReturnValue({ select, insert, update, delete: del });
    mockGetSupabaseClient.mockReturnValue({ from, rpc: vi.fn() });

    const lookup = (id: string) => CATALOG_PRODUCTS.find((p) => p.id === id);
    const res = await fetchUserCart(lookup);

    expect(res.error).toBeNull();
    expect(from).toHaveBeenCalledWith('cart_items');
    expect(select).toHaveBeenCalledWith('id, product_id, quantity');
    expect(order).toHaveBeenCalledWith('created_at', { ascending: true });
    expect(insert).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
    expect(res.items).toHaveLength(2);
    expect(res.items[0].subtotalCop).toBe(sku001.priceCop * 2);
    expect(computeCartTotal(res.items)).toBe(sku001.priceCop * 2 + sku002.priceCop);
  });

  it('rechaza cantidad cero, negativa, decimal y superior al stock antes de invocar RPC', async () => {
    const rpc = vi.fn();
    mockGetSupabaseClient.mockReturnValue({ rpc, from: vi.fn() });

    expect(validateRequestedQuantity(0, 12)).not.toBeNull();
    expect(validateRequestedQuantity(-3, 12)).not.toBeNull();
    expect(validateRequestedQuantity(2.5, 12)).not.toBeNull();
    expect(validateRequestedQuantity(13, 12)).not.toBeNull();

    const zeroRes = await upsertCartQuantity(sku001.id, 0, sku001.stock);
    const negRes = await upsertCartQuantity(sku001.id, -1, sku001.stock);
    const overRes = await upsertCartQuantity(sku001.id, sku001.stock + 1, sku001.stock);

    expect(zeroRes.error).toContain('entero positivo');
    expect(negRes.error).toContain('entero positivo');
    expect(overRes.error).toContain('supera el stock disponible');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('maneja errores de usuario anónimo (42501), producto inactivo (P0002), stock insuficiente y carrito vacío (P0001)', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: { code: '42501', message: 'permission denied for function upsert_cart_item' },
      })
      .mockResolvedValueOnce({
        data: null,
        error: { code: 'P0002', message: 'Producto no encontrado o inactivo.' },
      })
      .mockResolvedValueOnce({
        data: null,
        error: { code: 'P0001', message: 'Stock insuficiente para SKU001 (solicitado: 5, disponible: 2).' },
      })
      .mockResolvedValueOnce({
        data: null,
        error: {
          code: 'P0001',
          message: 'El carrito está vacío. Agregue al menos un artículo antes de iniciar un pedido.',
        },
      });
    mockGetSupabaseClient.mockReturnValue({ rpc, from: vi.fn() });

    const anonRes = await upsertCartQuantity(sku001.id, 1, sku001.stock);
    expect(anonRes.error).toContain('Inicia sesión');

    const inactiveRes = await upsertCartQuantity(sku001.id, 1, sku001.stock);
    expect(inactiveRes.error).toContain('inactivo');

    const stockOrderRes = await initiateOrderFromCart();
    expect(stockOrderRes.order).toBeNull();
    expect(stockOrderRes.error).toContain('Stock insuficiente');

    const emptyOrderRes = await initiateOrderFromCart();
    expect(emptyOrderRes.order).toBeNull();
    expect(emptyOrderRes.error).toContain('carrito está vacío');

    expect(formatCartRpcError({ code: '22023', message: 'La cantidad debe ser un entero positivo.' })).toContain(
      'entero positivo',
    );
  });

  it('inicia pedido invocando initiate_order_from_cart sin enviar precios desde el cliente', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [
        {
          order_id: 'ord-001',
          total_cop: 49000,
          item_count: 2,
          status: 'INITIATED',
          created_at: '2026-12-06T20:00:00Z',
        },
      ],
      error: null,
    });
    mockGetSupabaseClient.mockReturnValue({ rpc, from: vi.fn() });

    const res = await initiateOrderFromCart();
    expect(rpc).toHaveBeenCalledWith('initiate_order_from_cart');
    expect(rpc.mock.calls[0]).toHaveLength(1);
    expect(res.error).toBeNull();
    expect(res.order).toEqual({
      orderId: 'ord-001',
      totalCop: 49000,
      itemCount: 2,
      status: 'INITIATED',
      createdAt: '2026-12-06T20:00:00Z',
    });
  });

  it('en modo offline (sin cliente Supabase) no simula escritura ni pedidos', async () => {
    mockGetSupabaseClient.mockReturnValue(null);

    const fetchRes = await fetchUserCart(() => sku001);
    expect(fetchRes).toEqual({ items: [], error: null });

    const upsertRes = await upsertCartQuantity(sku001.id, 1, sku001.stock);
    expect(upsertRes.error).toContain('en línea');

    const removeRes = await removeCartItem(sku001.id);
    expect(removeRes.error).toContain('en línea');

    const orderRes = await initiateOrderFromCart();
    expect(orderRes.order).toBeNull();
    expect(orderRes.error).toContain('en línea');
  });

  it('reproduce flujo completo de carrito (agregar, leer, modificar, retirar, iniciar pedido) con producto de prueba aislado', async () => {
    const testProduct = {
      ...sku001,
      id: '00000000-0000-0000-0000-000000999001',
      sku: 'SKU999001',
      displayName: 'Producto de prueba aislado',
      priceCop: 25000,
      stock: 10,
    };

    const cartState = new Map<string, number>();
    let remoteStock = testProduct.stock;
    let orderSeq = 0;

    const rpc = vi.fn(async (fnName: string, args?: Record<string, unknown>) => {
      if (fnName === 'upsert_cart_item') {
        const pid = String(args?.p_product_id ?? '');
        const qty = Number(args?.p_quantity ?? 0);
        if (qty <= 0) return { data: null, error: { code: '22023', message: 'Cantidad inválida' } };
        if (qty > remoteStock) {
          return { data: null, error: { code: 'P0001', message: 'Stock insuficiente' } };
        }
        cartState.set(pid, qty);
        return { data: { id: `row-${pid}`, product_id: pid, quantity: qty }, error: null };
      }

      if (fnName === 'remove_cart_item') {
        const pid = String(args?.p_product_id ?? '');
        cartState.delete(pid);
        return { data: true, error: null };
      }

      if (fnName === 'initiate_order_from_cart') {
        const qty = cartState.get(testProduct.id) ?? 0;
        if (qty === 0) {
          return { data: null, error: { code: 'P0001', message: 'El carrito está vacío.' } };
        }
        remoteStock -= qty;
        cartState.clear();
        orderSeq += 1;
        return {
          data: [
            {
              order_id: `ord-test-${orderSeq}`,
              total_cop: testProduct.priceCop * qty,
              item_count: qty,
              status: 'INITIATED',
              created_at: '2026-12-06T20:05:00Z',
            },
          ],
          error: null,
        };
      }

      return { data: null, error: { message: 'RPC no soportado' } };
    });

    const from = vi.fn(() => ({
      select: vi.fn(() => ({
        order: vi.fn(async () => ({
          data: Array.from(cartState.entries()).map(([product_id, quantity]) => ({
            id: `row-${product_id}`,
            product_id,
            quantity,
          })),
          error: null,
        })),
      })),
    }));

    mockGetSupabaseClient.mockReturnValue({ rpc, from });

    const lookup = (id: string) =>
      id === testProduct.id ? { ...testProduct, stock: remoteStock } : undefined;

    expect((await upsertCartQuantity(testProduct.id, 1, remoteStock)).error).toBeNull();
    let cart = await fetchUserCart(lookup);
    expect(cart.error).toBeNull();
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].subtotalCop).toBe(25000);
    expect(computeCartTotal(cart.items)).toBe(25000);

    expect((await upsertCartQuantity(testProduct.id, 3, remoteStock)).error).toBeNull();
    cart = await fetchUserCart(lookup);
    expect(cart.items[0].quantity).toBe(3);
    expect(cart.items[0].subtotalCop).toBe(75000);
    expect(computeCartTotal(cart.items)).toBe(75000);

    expect((await removeCartItem(testProduct.id)).error).toBeNull();
    cart = await fetchUserCart(lookup);
    expect(cart.items).toHaveLength(0);

    expect((await upsertCartQuantity(testProduct.id, 2, remoteStock)).error).toBeNull();
    const orderRes = await initiateOrderFromCart();
    expect(orderRes.error).toBeNull();
    expect(orderRes.order).toEqual({
      orderId: 'ord-test-1',
      totalCop: 50000,
      itemCount: 2,
      status: 'INITIATED',
      createdAt: '2026-12-06T20:05:00Z',
    });
    expect(remoteStock).toBe(8);

    cart = await fetchUserCart(lookup);
    expect(cart.items).toHaveLength(0);
  });
});
