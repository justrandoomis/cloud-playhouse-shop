import { useMemo } from 'react';
import { Truck, Percent, Check } from 'lucide-react';
import type { DeliveryTier } from '@/hooks/useDeliveryPrices';
import type { DiscountTier } from '@/hooks/useDiscountTiers';
import { useLanguage } from '@/context/LanguageContext';

interface CartProgressBarProps {
  subtotal: number;
  deliveryTiers: DeliveryTier[];
  discountTiers: DiscountTier[];
  baseDeliveryPrice: number;
}

interface MilestoneItem {
  label: string;
  threshold: number;
  type: 'delivery' | 'discount';
  icon: React.ReactNode;
}

const CartProgressBar = ({ subtotal, deliveryTiers, discountTiers, baseDeliveryPrice }: CartProgressBarProps) => {
  const { t, dir } = useLanguage();

  const deliveryOffers = useMemo(() => deliveryTiers.filter((tier, i) =>
    tier.minOrderValue > 0 && tier.deliveryPrice < (deliveryTiers[i - 1]?.deliveryPrice ?? baseDeliveryPrice)
  ), [deliveryTiers, baseDeliveryPrice]);
  const nextDeliveryMilestone = useMemo((): MilestoneItem | null => {
    for (const offer of deliveryOffers) {
      if (subtotal < offer.minOrderValue) {
        const isFree = offer.deliveryPrice === 0;
        return {
          label: isFree ? t('freeDelivery') : t('deliveryDiscount'),
          threshold: offer.minOrderValue,
          type: 'delivery',
          icon: <Truck size={18} />,
        };
      }
    }
    return null;
  }, [deliveryOffers, subtotal, t]);

  // Get the NEXT unreached milestone for discount
  const nextDiscountMilestone = useMemo((): MilestoneItem | null => {
    const currency = t('currency');
    const active = discountTiers
      .filter(t => t.isActive)
      .sort((a, b) => a.minOrderValue - b.minOrderValue);
    for (const tier of active) {
      if (subtotal < tier.minOrderValue) {
        return {
          label: tier.discountPercentage > 0
            ? `${t('extraDiscount')} ${tier.discountPercentage}%`
            : `${t('extraDiscount')} ${tier.discountFixed.toLocaleString()} ${currency}`,
          threshold: tier.minOrderValue,
          type: 'discount',
          icon: <Percent size={18} />,
        };
      }
    }
    return null;
  }, [discountTiers, subtotal, t]);

  const milestones = [nextDeliveryMilestone, nextDiscountMilestone].filter(Boolean) as MilestoneItem[];

  // Show completion message when all milestones reached
  const allReached = milestones.length === 0;

  // Check if there are ANY tiers configured at all
  const hasAnyDeliveryTiers = deliveryOffers.length > 0;
  const hasAnyDiscountTiers = discountTiers.filter(t => t.isActive).length > 0;

  if (!hasAnyDeliveryTiers && !hasAnyDiscountTiers) return null;

  if (allReached) {
    return (
      <div dir={dir} role="status" className="flex items-center gap-2 pb-3 border-b text-emerald-800 dark:text-emerald-300">
        <Check size={18} className="shrink-0" />
        <p className="text-sm font-bold">{t('allOffersUnlocked')}</p>
      </div>
    );
  }

  return (
    <div dir={dir} className="pb-4 border-b space-y-3">
      {milestones.map(m => {
        const remaining = m.threshold - subtotal;
        const progress = Math.max(0, Math.min(100, subtotal / m.threshold * 100));
        return (
          <div key={m.type}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-primary shrink-0" aria-hidden="true">{m.icon}</span>
              <p className="text-sm leading-snug text-muted-foreground">
                {t('addAmount')}{' '}
                <strong className="text-foreground">{remaining.toLocaleString()} {t('currency')}</strong>{' '}
                {t('toGet')}{' '}
                <strong className="text-primary">{m.label}</strong>
              </p>
            </div>
            <div className="h-1.5 bg-secondary overflow-hidden rounded-full"
              role="progressbar" aria-label={m.label} aria-valuenow={Math.round(progress)}>
              <div className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-300"
                style={{ width: `${progress}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CartProgressBar;
