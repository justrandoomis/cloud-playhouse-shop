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
          icon: <Truck size={13} />,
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
          icon: <Percent size={13} />,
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
      <div dir={dir} className="rounded-xl border border-border/40 bg-card/90 backdrop-blur-sm overflow-hidden">
        <div className="px-3 py-3 flex items-center gap-2 justify-center">
          <div className="w-6 h-6 rounded-full flex items-center justify-center bg-emerald-500/15 text-emerald-500">
            <Check size={14} />
          </div>
          <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            {t('allOffersUnlocked') || '🎉 تم فتح جميع العروض!'}
          </p>
        </div>
      </div>
    );
  }

  const currency = t('currency');

  return (
    <div dir={dir} className="rounded-xl border border-border/40 bg-card/90 backdrop-blur-sm overflow-hidden">
      <div className="px-3 py-2.5 space-y-2">
        {milestones.map((m, i) => {
          const remaining = m.threshold - subtotal;
          const progress = Math.min((subtotal / m.threshold) * 100, 100);
          const colorClass = m.type === 'discount' ? 'text-amber-800 dark:text-amber-300' : 'text-sky-800 dark:text-sky-300';
          const bgClass = m.type === 'discount' ? 'bg-amber-500/15' : 'bg-sky-500/15';
          const barClass = m.type === 'discount'
            ? 'bg-gradient-to-r from-amber-500 to-orange-400'
            : 'bg-gradient-to-r from-sky-500 to-blue-400';

          return (
            <div key={i} className={i > 0 ? 'pt-2 border-t border-border/30' : ''}>
              <div className="flex items-center gap-2 mb-1.5">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${bgClass} ${colorClass}`}>
                  {m.icon}
                </div>
                <p className="text-xs leading-snug">
                  <span className="text-muted-foreground">{t('addAmount')} </span>
                  <span className={`font-bold ${colorClass}`}>{remaining.toLocaleString()} {currency}</span>
                  <span className="text-muted-foreground"> {t('toGet')} </span>
                  <span className={`font-semibold ${colorClass}`}>{m.label}</span>
                </p>
              </div>
              <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out relative ${barClass}`}
                  style={{ width: `${progress}%` }}
                >
                  <div className="absolute inset-0 overflow-hidden rounded-full">
                    <div className="absolute inset-0 w-[200%] bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite_linear]" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};

export default CartProgressBar;
