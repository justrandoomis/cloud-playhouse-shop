import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterCatalog, stockFor, catalogPrice } from '../src/lib/catalog.ts';

const toy = { id: 'a', name: 'أرنب', nameEn: 'Cloud bunny', descriptionKu: 'کەروێشک', category: 'دمى ', price: 10, dealType: 'super_deals', barcode: '123' };
const bag = { id: 'b', name: 'bag', price: 8, description: 'green cloud', category: 'bags', variants: [
  { name: 'red', stock: 0, price: 4 }, { name: 'blue', stock: 2, price: 14 },
] };
const products = [toy, bag];

test('search matches Arabic diacritics, translations, descriptions, variants and digits', () => {
  for (const query of ['  ارنَـب ', 'BUNNY cloud', 'کەروێشک', '١٢٣']) {
    assert.deepEqual(filterCatalog(products, query, 'دمى', 'newest', 'ar'), [toy]);
  }
  assert.deepEqual(filterCatalog(products, 'green blue', null, 'newest', 'en'), [bag]);
});

test('deal filters and search terms both apply', () => {
  assert.deepEqual(filterCatalog(products, 'cloud', 'super_deals_filter', 'newest', 'en'), [toy]);
  assert.deepEqual(filterCatalog(products, 'bag', 'super_deals_filter', 'newest', 'en'), []);
});

test('sort by displayed price uses the first available variant without mutating catalog order', () => {
  assert.equal(stockFor(bag), 2);
  assert.equal(catalogPrice(bag), 14);
  assert.deepEqual(filterCatalog(products, '', null, 'highPrice', 'en'), [bag, toy]);
  assert.deepEqual(filterCatalog(products, '', null, 'lowPrice', 'en', p => catalogPrice(p, p === bag ? 50 : 0)), [bag, toy]);
  assert.deepEqual(products, [toy, bag]);
});
