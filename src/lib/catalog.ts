import { categoryLabel } from './categoryLabel.ts';
import type { Product } from '../types/index.ts';

export type CatalogSort = 'newest' | 'name' | 'lowPrice' | 'highPrice';
export type CatalogLanguage = 'ar' | 'en' | 'ku';

export function normalizeQuery(value = '') {
  return value.normalize('NFKC').toLowerCase()
    .replace(/\u0640|[\u064b-\u065f]|\u0670/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .trim().replace(/\s+/g, ' ');
}

export function productName(product: Product, language: CatalogLanguage) {
  const translated = language === 'ku' ? product.nameKu : language === 'en' ? product.nameEn : null;
  return translated || product.name;
}

export function stockFor(product: Product) {
  return product.variants?.length
    ? product.variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0)
    : product.stock;
}

export function defaultVariant(product: Product) {
  return product.variants?.find(v => v.stock > 0) ?? product.variants?.[0];
}

export function catalogPrice(product: Product, discount = 0) {
  const price = defaultVariant(product)?.price ?? product.price;
  return Math.round(price * (1 - discount / 100));
}

export function filterCatalog(
  products: Product[],
  query: string,
  category: string | null,
  sort: CatalogSort,
  language: CatalogLanguage,
  price: (item: Product) => number = catalogPrice,
) {
  const words = normalizeQuery(query).split(' ').filter(Boolean);
  const matches = products.filter(product => {
    if (category === 'super_deals_filter' || category === 'choice_filter') {
      if (product.dealType !== category.slice(0, -7)) return false;
    } else if (category && category.trim() !== product.category.trim()) {
      return false;
    }
    if (!words.length) return true;
    const text = normalizeQuery([
      product.name, product.nameEn, product.nameKu, product.category, categoryLabel(product.category, language),
      product.description, product.descriptionEn, product.descriptionKu, product.barcode,
      ...product.variants?.map(v => [v.name, v.nameKu, v.nameEn, v.size].join(' ')) ?? [],
    ].join(' '));
    return words.every(word => text.includes(word));
  });

  if (sort === 'name') {
    const collator = new Intl.Collator(language, { numeric: true });
    matches.sort((a, b) => collator.compare(productName(a, language), productName(b, language)));
  } else if (sort === 'lowPrice' || sort === 'highPrice') {
    const direction = sort === 'lowPrice' ? 1 : -1;
    matches.sort((a, b) => direction * (price(a) - price(b)));
  }
  return matches;
}
