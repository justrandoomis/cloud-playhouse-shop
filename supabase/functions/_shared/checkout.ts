// The browser and create-order pass their own catalog snapshots to this calculation.
// The order function always uses prices and stock read from the database.
export interface OrderLine {
  productId: string;
  variantId?: string;
  quantity: number;
  bundleId?: string;
  bundleInstanceId?: string;
}

interface PricedLine extends OrderLine {
  price: number;
  stock: number;
  promotion?: number;
}

interface BundleOffer {
  productIds: string[];
  bundlePrice: number;
}

export function validOrderLine(item: OrderLine): boolean {
  return !!item && typeof item.productId === 'string' && !!item.productId &&
    Number.isSafeInteger(item.quantity) && item.quantity > 0 &&
    (item.variantId == null || (typeof item.variantId === 'string' && !!item.variantId)) &&
    ((item.bundleId == null && item.bundleInstanceId == null) ||
      (typeof item.bundleId === 'string' && !!item.bundleId &&
       typeof item.bundleInstanceId === 'string' && !!item.bundleInstanceId));
}

export function priceCart(lines: PricedLine[], bundles: ReadonlyMap<string, BundleOffer>) {
  const groups = new Map<string, number[]>();
  const remaining = new Map<string, number>();
  const keys = lines.map(line => JSON.stringify([line.productId, line.variantId]));
  const prices = lines.map((line, i) => {
    const key = keys[i];
    remaining.set(key, (remaining.get(key) ?? line.stock) - line.quantity);
    if (line.bundleInstanceId) {
      const indices = groups.get(line.bundleInstanceId) ?? [];
      indices.push(i);
      groups.set(line.bundleInstanceId, indices);
    }
    return line.promotion
      ? Math.max(0, Math.round(line.price * (1 - line.promotion / 100)))
      : line.price;
  });

  const intact = new Set<string>();
  let bundleDiscount = 0;
  for (const [instanceId, indices] of groups) {
    const id = lines[indices[0]].bundleId;
    const offer = id && bundles.get(id);
    if (!offer || !Number.isFinite(offer.bundlePrice) || offer.bundlePrice < 0) continue;
    const required = new Set(offer.productIds);
    if (required.size !== indices.length || !indices.every(i =>
      lines[i].bundleId === id && lines[i].quantity === 1 && required.delete(lines[i].productId)
    )) continue;

    intact.add(instanceId);
    const base = indices.reduce((sum, i) => sum + lines[i].price, 0);
    bundleDiscount += Math.max(0, base - offer.bundlePrice);
    // Bundle pricing replaces product promotions. Keep the full amount exact
    // even if rounding several small shares would otherwise exceed the offer.
    let balance = offer.bundlePrice;
    indices.forEach((index, position) => {
      const share = Math.round(offer.bundlePrice * lines[index].price / (base || 1));
      prices[index] = position === indices.length - 1 ? balance : Math.min(balance, share);
      balance -= prices[index];
    });
  }

  const subtotal = prices.reduce((sum, price, i) => sum + price * lines[i].quantity, 0);
  return {
    prices,
    subtotal,
    bundleDiscount,
    intact,
    remainingStock: keys.map(key => remaining.get(key)!),
  };
}

export function orderTotals(subtotal: number, coupon: number, automatic: number, delivery: number) {
  const couponDiscount = Math.max(0, Math.min(coupon, subtotal));
  const autoDiscount = Math.max(0, Math.min(automatic, subtotal - couponDiscount));
  return { couponDiscount, autoDiscount, total: subtotal - couponDiscount - autoDiscount + delivery };
}

export function deliveryFee(
  province: string,
  subtotal: number | undefined,
  prices: { province: string; price: number; isException: boolean }[],
  tiers: { minOrderValue: number; deliveryPrice: number }[],
) {
  const exception = prices.find(p => p.province === province && p.isException);
  if (exception) return exception.price;
  const fallback = prices.find(p => p.province === province)?.price ?? 5000;
  if (subtotal === undefined) return fallback;
  // The tiers query returns ascending thresholds. Below the first threshold
  // the province-specific price still applies.
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (subtotal >= tiers[i].minOrderValue) return tiers[i].deliveryPrice;
  }
  return fallback;
}
