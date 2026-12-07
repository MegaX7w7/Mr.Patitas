import assert from 'node:assert/strict';
import { createClient } from '../../frontend/node_modules/@supabase/supabase-js/dist/index.mjs';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
const USER_A_EMAIL = process.env.TEST_USER_A_EMAIL || '';
const USER_A_PASSWORD = process.env.TEST_USER_A_PASSWORD || '';
const USER_B_EMAIL = process.env.TEST_USER_B_EMAIL || '';
const USER_B_PASSWORD = process.env.TEST_USER_B_PASSWORD || '';
const TEST_SKU = process.env.TEST_SKU || 'SKU001';
const RUN_DESTRUCTIVE_CHECKOUT = process.env.RUN_REMOTE_CHECKOUT_TESTS === 'true';

function requireEnv(name, value) {
  if (!value) {
    throw new Error(`Falta la variable de entorno requerida: ${name}`);
  }
}

function makeClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

async function run() {
  requireEnv('SUPABASE_URL', SUPABASE_URL);
  requireEnv('SUPABASE_PUBLISHABLE_KEY', SUPABASE_KEY);
  requireEnv('TEST_USER_A_EMAIL', USER_A_EMAIL);
  requireEnv('TEST_USER_A_PASSWORD', USER_A_PASSWORD);
  requireEnv('TEST_USER_B_EMAIL', USER_B_EMAIL);
  requireEnv('TEST_USER_B_PASSWORD', USER_B_PASSWORD);

  const anon = makeClient();
  const clientA = makeClient();
  const clientB = makeClient();

  const { data: product, error: prodErr } = await anon
    .from('products')
    .select('id, sku, price_cop, stock')
    .eq('sku', TEST_SKU)
    .single();
  assert.equal(prodErr, null, `No se pudo leer ${TEST_SKU}`);
  assert.ok(product && product.stock >= 2, `${TEST_SKU} requiere stock >= 2 para las pruebas`);

  const anonUpsert = await anon.rpc('upsert_cart_item', { p_product_id: product.id, p_quantity: 1 });
  assert.ok(anonUpsert.error, 'Escenario 4: anon debe ser rechazado en upsert_cart_item');

  const anonRemove = await anon.rpc('remove_cart_item', { p_product_id: product.id });
  assert.ok(anonRemove.error, 'Escenario 4: anon debe ser rechazado en remove_cart_item');

  const anonOrder = await anon.rpc('initiate_order_from_cart');
  assert.ok(anonOrder.error, 'Escenario 4: anon debe ser rechazado en initiate_order_from_cart');

  const signInA = await clientA.auth.signInWithPassword({
    email: USER_A_EMAIL,
    password: USER_A_PASSWORD,
  });
  assert.equal(signInA.error, null, `Login Usuario A falló: ${signInA.error?.message}`);

  const signInB = await clientB.auth.signInWithPassword({
    email: USER_B_EMAIL,
    password: USER_B_PASSWORD,
  });
  assert.equal(signInB.error, null, `Login Usuario B falló: ${signInB.error?.message}`);

  await clientA.rpc('remove_cart_item', { p_product_id: product.id });
  await clientB.rpc('remove_cart_item', { p_product_id: product.id });

  const directInsert = await clientA
    .from('cart_items')
    .insert({ user_id: signInA.data.user.id, product_id: product.id, quantity: 1 });
  assert.ok(directInsert.error, 'Escritura directa INSERT en cart_items debe estar revocada');

  const zeroQty = await clientA.rpc('upsert_cart_item', { p_product_id: product.id, p_quantity: 0 });
  assert.ok(zeroQty.error, 'Escenario 6: cantidad 0 debe rechazarse');

  const negQty = await clientA.rpc('upsert_cart_item', { p_product_id: product.id, p_quantity: -2 });
  assert.ok(negQty.error, 'Escenario 6: cantidad negativa debe rechazarse');

  const overQty = await clientA.rpc('upsert_cart_item', {
    p_product_id: product.id,
    p_quantity: product.stock + 10,
  });
  assert.ok(overQty.error, 'Escenario 7: cantidad superior al stock debe rechazarse');

  const emptyCheckout = await clientA.rpc('initiate_order_from_cart');
  assert.ok(emptyCheckout.error, 'Escenario 8: checkout con carrito vacío debe rechazarse');

  const addA = await clientA.rpc('upsert_cart_item', { p_product_id: product.id, p_quantity: 1 });
  assert.equal(addA.error, null, `Escenario 1 falló: ${addA.error?.message}`);

  const updateA = await clientA.rpc('upsert_cart_item', { p_product_id: product.id, p_quantity: 2 });
  assert.equal(updateA.error, null, `Escenario 2 falló: ${updateA.error?.message}`);

  const cartBRead = await clientB.from('cart_items').select('id, product_id, quantity');
  assert.equal(cartBRead.error, null);
  assert.equal(
    (cartBRead.data ?? []).filter((row) => row.product_id === product.id).length,
    0,
    'Escenario 5: Usuario B no debe ver ítems del carrito de Usuario A',
  );

  await clientB.rpc('remove_cart_item', { p_product_id: product.id });
  const cartAAfterB = await clientA
    .from('cart_items')
    .select('quantity')
    .eq('product_id', product.id)
    .single();
  assert.equal(cartAAfterB.data?.quantity, 2, 'Escenario 5: Usuario B no puede modificar el carrito de A');

  const [mod1, mod2] = await Promise.all([
    clientA.rpc('upsert_cart_item', { p_product_id: product.id, p_quantity: 1 }),
    clientA.rpc('upsert_cart_item', { p_product_id: product.id, p_quantity: 2 }),
  ]);
  assert.equal(mod1.error, null, `Escenario 12 (mod1) falló: ${mod1.error?.message}`);
  assert.equal(mod2.error, null, `Escenario 12 (mod2) falló: ${mod2.error?.message}`);

  const afterConcurrentMods = await clientA
    .from('cart_items')
    .select('id, quantity')
    .eq('product_id', product.id);
  assert.equal(afterConcurrentMods.data?.length, 1, 'Escenario 12: debe existir exactamente 1 fila');
  assert.ok(
    [1, 2].includes(afterConcurrentMods.data?.[0]?.quantity),
    'Escenario 12: cantidad final consistente con una de las operaciones válidas',
  );

  const removeA = await clientA.rpc('remove_cart_item', { p_product_id: product.id });
  assert.equal(removeA.error, null, `Escenario 3 falló: ${removeA.error?.message}`);

  if (RUN_DESTRUCTIVE_CHECKOUT) {
    const { data: freshProduct } = await anon
      .from('products')
      .select('id, sku, price_cop, stock')
      .eq('id', product.id)
      .single();
    assert.ok(freshProduct && freshProduct.stock >= 2, 'Se requiere stock >= 2 para prueba de checkout');

    const requestedPerUser = Math.floor(freshProduct.stock / 2) + 1;
    const prepA = await clientA.rpc('upsert_cart_item', {
      p_product_id: freshProduct.id,
      p_quantity: requestedPerUser,
    });
    const prepB = await clientB.rpc('upsert_cart_item', {
      p_product_id: freshProduct.id,
      p_quantity: requestedPerUser,
    });
    assert.equal(prepA.error, null);
    assert.equal(prepB.error, null);

    const [orderA, orderB] = await Promise.all([
      clientA.rpc('initiate_order_from_cart'),
      clientB.rpc('initiate_order_from_cart'),
    ]);

    const succeeded = [orderA, orderB].filter((res) => !res.error);
    const failed = [orderA, orderB].filter((res) => Boolean(res.error));

    assert.equal(succeeded.length, 1, 'Escenario 13: exactamente un pedido concurrente debe completarse');
    assert.equal(failed.length, 1, 'Escenario 13: exactamente un pedido concurrente debe rechazarse');

    const winnerRow = Array.isArray(succeeded[0].data) ? succeeded[0].data[0] : succeeded[0].data;
    assert.equal(
      winnerRow.total_cop,
      freshProduct.price_cop * requestedPerUser,
      'Escenario 9: el total debe calcularse con el precio en PostgreSQL',
    );

    const { data: postProduct } = await anon
      .from('products')
      .select('stock')
      .eq('id', freshProduct.id)
      .single();
    assert.equal(
      postProduct.stock,
      freshProduct.stock - requestedPerUser,
      'Escenario 10 y 13: descuento exacto de inventario sin sobreventa',
    );

    const winnerClient = !orderA.error ? clientA : clientB;
    const loserClient = orderA.error ? clientA : clientB;

    const winnerCart = await winnerClient.from('cart_items').select('id');
    assert.equal(winnerCart.data?.length, 0, 'Escenario 11: carrito del pedido ganador debe vaciarse');

    const loserCart = await loserClient
      .from('cart_items')
      .select('id')
      .eq('product_id', freshProduct.id);
    assert.equal(
      loserCart.data?.length,
      1,
      'Escenario 14: rollback completo preserva el carrito del pedido rechazado',
    );

    await loserClient.rpc('remove_cart_item', { p_product_id: freshProduct.id });
  }

  console.log(
    `Pruebas remotas completadas correctamente (modo checkout destructivo=${RUN_DESTRUCTIVE_CHECKOUT}).`,
  );
}

run().catch((err) => {
  console.error('Fallo en pruebas de integración Supabase:', err);
  process.exit(1);
});
