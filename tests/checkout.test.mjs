import assert from 'node:assert/strict';
import test from 'node:test';
import { cartWithoutBundle, itemKey, orderItemNotes, restoreCart } from '../src/lib/cart.ts';
import { deliveryFee, orderTotals, priceCart, validOrderLine } from '../supabase/functions/_shared/checkout.ts';

const product = { id: 'a', name: 'Cloud', price: 1000, stock: 2 };
const single = { product, quantity: 1 };
const line = { productId: 'a', price: 1000, quantity: 1, stock: 2, promotion: 20 };
const pack = { bundleId: 'pack', bundleInstanceId: 'pack1' };
const offers = new Map([['pack', { productIds: ['a', 'b'], bundlePrice: 2400 }]]);
const pair = [{ ...line, ...pack }, { ...line, ...pack, productId: 'b', price: 2000 }];

test('intact bundles replace product promotions, while regular items retain them', () => {
  const result = priceCart([line, ...pair], offers);
  assert.deepEqual(result.prices, [800, 800, 1600]);
  assert.equal(result.bundleDiscount, 600);
  assert.equal(result.subtotal, 3200);
  assert.deepEqual(result.remainingStock, [0, 0, 1]);
});

test('a bundle must have exactly one of each required product', () => {
  for (const items of [[pair[0]], [pair[0], pair[0]], [{ ...pair[0], quantity: 2 }, pair[1]],
    [pair[0], { ...pair[1], bundleId: 'other' }]]) {
    const result = priceCart(items, offers);
    assert.equal(result.intact.size, 0);
    assert.equal(result.bundleDiscount, 0);
  }
});

test('bundle shares preserve whole-dinar totals even after rounding', () => {
  const productIds = ['a', 'b', 'c', 'd'];
  const items = productIds.map(productId => ({ ...line, ...pack, productId }));
  const result = priceCart(items, new Map([['pack', { productIds, bundlePrice: 2 }]]));
  assert.equal(result.subtotal, 2);
  assert.ok(result.prices.every(p => p >= 0));
});

test('stock is aggregated across bundles and singles but kept separate for variants', () => {
  const otherPair = pair.map(item => ({ ...item, bundleInstanceId: 'pack2' }));
  const result = priceCart([line, ...pair, ...otherPair, { ...line, variantId: 'red' }], offers);
  assert.deepEqual(result.remainingStock, [-1, -1, 0, -1, 0, 1]);
});

test('invalid quantities and incomplete bundle references are rejected', () => {
  for (const quantity of [-1, 0, null, 0.5, '1', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(validOrderLine({ ...line, quantity }), false);
  }
  assert.equal(validOrderLine({ ...line, bundleId: 'pack' }), false);
  assert.equal(validOrderLine(pair[0]), true);
});

test('discounts cannot offset delivery fees or make an order negative', () => {
  assert.deepEqual(orderTotals(3200, 3000, 400, 500), { couponDiscount: 3000, autoDiscount: 200, total: 500 });
  assert.equal(orderTotals(1000, 2000, 100, 0).total, 0);
});

test('delivery uses the province fallback below the first tier and honors free exceptions', () => {
  const prices = [{ province: 'A', price: 4500 }, { province: 'B', price: 0, isException: true }];
  const tiers = [{ minOrderValue: 3500, deliveryPrice: 2000 }, { minOrderValue: 5000, deliveryPrice: 0 }];
  const subtotal = priceCart([line, ...pair], offers).subtotal;
  assert.equal(deliveryFee('A', subtotal, prices, tiers), 4500);
  assert.equal(deliveryFee('A', 3500, prices, tiers), 2000);
  assert.equal(deliveryFee('A', 5000, prices, tiers), 0);
  assert.equal(deliveryFee('B', 4000, prices, tiers), 0);
  assert.equal(deliveryFee('C', subtotal, prices, tiers), 5000);
});

test('bundle removal preserves matching singles and other bundle instances', () => {
  const first = { ...single, ...pack };
  const second = { ...first, bundleInstanceId: 'pack2' };
  assert.deepEqual(cartWithoutBundle([single, first, second], 'pack1'), [single, second]);
});

test('item notes stay with their variant and exclude removed products', () => {
  const red = { ...single, selectedVariant: { id: 'red', name: 'Red' } };
  const notes = { [itemKey(single)]: 'Gift', [itemKey(red)]: '  Wrap  ', removed: 'Ignore' };
  assert.equal(orderItemNotes([single, red], notes), 'Cloud: Gift | Cloud (Red): Wrap');
});

test('a corrupt saved cart cannot crash the shop or drop unrelated valid lines', () => {
  for (const raw of [null, '[', '{}', 'false']) assert.deepEqual(restoreCart(raw), []);
  assert.deepEqual(restoreCart(JSON.stringify([null, {}, { ...single, quantity: -1 }, single])), [single]);
});
