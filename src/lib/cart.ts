import type { CartItem } from '@/types';

export function itemKey(item: CartItem) {
  return JSON.stringify([item.product.id, item.selectedVariant?.id, item.bundleInstanceId]);
}

export function orderItemNotes(cart: CartItem[], notes: Record<string, string>) {
  return cart.flatMap(item => {
    const note = notes[itemKey(item)]?.trim();
    if (!note) return [];
    const variant = item.selectedVariant ? ` (${item.selectedVariant.name})` : '';
    return [`${item.product.name}${variant}: ${note}`];
  }).join(' | ');
}

export function cartWithoutBundle(cart: CartItem[], instanceId: string) {
  return cart.filter(item => item.bundleInstanceId !== instanceId);
}

export function restoreCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item: CartItem) =>
      item?.product && typeof item.product.id === 'string' && item.product.id &&
      typeof item.product.name === 'string' && Number.isFinite(item.product.price) &&
      Number.isSafeInteger(item.quantity) && item.quantity > 0 &&
      (!item.selectedVariant || (typeof item.selectedVariant.id === 'string' &&
        Number.isFinite(item.selectedVariant.price))) &&
      (item.bundleInstanceId == null || typeof item.bundleInstanceId === 'string')
    );
  } catch {
    return [];
  }
}
