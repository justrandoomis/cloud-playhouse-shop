import { useMemo } from 'react';
import { Truck, Percent, Gift, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { useDiscountTiers } from '@/hooks/useDiscountTiers';
import { useLanguage } from '@/context/LanguageContext';

interface CartProgressBarProps {
  subtotal: number;
}

interface Milestone {
  label: string;
  threshold: number;
  type: 'delivery' | 'discount';
  icon: React.ReactNode;
}

const CartProgressBar = ({ subtotal }: CartProgressBarProps) => {
  const { deliveryTiers } = useDeliveryPrices();
  const { discountTiers } = useDiscountTiers();
  const { t, language, dir } = useLanguage();

  const milestones = useMemo(() => {
    const result: Milestone[] = [];
    const currency = t('currency');

    const sortedDelivery = [...deliveryTiers].sort((a, b) => a.minOrderValue - b.minOrderValue);
    for (let i = 1; i < sortedDelivery.length; i++) {
      const tier = sortedDelivery[i];
      const prevTier = sortedDelivery[i - 1];
      if (tier.deliveryPrice < prevTier.deliveryPrice) {
        const isFree = tier.deliveryPrice === 0;
        result.push({
          label: isFree ? t('freeDelivery') : `${t('deliveryFee')} ${tier.deliveryPrice.toLocaleString()} ${currency}`,
          threshold: tier.minOrderValue,
          type: 'delivery',
          icon: isFree ? <Gift size={12} /> : <Truck size={12} />,
        });
      }
    }

    for (const tier of discountTiers) {
      if (!tier.isActive) continue;
      result.push({
        label: tier.discountPercentage > 0
          ? `${t('discount')} ${tier.discountPercentage}%`
          : `${t('discount')} ${tier.discountFixed.toLocaleString()} ${currency}`,
        threshold: tier.minOrderValue,
        type: 'discount',
        icon: <Percent size={12} />,
      });
    }

    return result.sort((a, b) => a.threshold - b.threshold);
  }, [deliveryTiers, discountTiers, language]);

  if (milestones.length === 0) return null;

  // Find next unreached milestone
  const nextIndex = milestones.findIndex(m => subtotal < m.threshold);
  const allReached = nextIndex === -1;
  const active = allReached ? milestones[milestones.length - 1] : milestones[nextIndex];
  const remaining = allReached ? 0 : active.threshold - subtotal;
  const progress = allReached ? 100 : Math.min((subtotal / active.threshold) * 100, 100);
  const step = allReached ? milestones.length : nextIndex;

  const ArrowIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <div dir={dir} className="relative rounded-xl border border-border/40 bg-card/90 backdrop-blur-sm overflow-hidden">
      {/* Compact single-row layout */}
      <div className="px-3 py-2.5 flex items-center gap-2.5">
        {/* Icon */}
        <div className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center ${
          allReached 
            ? 'bg-emerald-500/15 text-emerald-500' 
            : active.type === 'discount' 
              ? 'bg-amber-500/15 text-amber-500' 
              : 'bg-sky-500/15 text-sky-500'
        }`}>
          {allReached ? <Check size={14} strokeWidth={3} /> : active.icon}
        </div>

        {/* Text + progress */}
        <div className="flex-1 min-w-0 space-y-1">
          {!allReached ? (
            <p className="text-xs leading-tight truncate">
              <span className="text-muted-foreground">{t('addAmount')} </span>
              <span className={`font-bold ${active.type === 'discount' ? 'text-amber-500' : 'text-sky-500'}`}>
                {remaining.toLocaleString()} {t('currency')}
              </span>
              <span className="text-muted-foreground"> {t('toGet')} </span>
              <span className={`font-semibold ${active.type === 'discount' ? 'text-amber-500' : 'text-sky-500'}`}>
                {active.label}
              </span>
            </p>
          ) : (
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              ✨ {t('allOffersUnlocked')}
            </p>
          )}

          {/* Thin progress bar */}
          <div className="h-1 bg-muted/50 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out relative ${
                allReached
                  ? 'bg-emerald-500'
                  : active.type === 'discount'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                    : 'bg-gradient-to-r from-sky-500 to-primary'
              }`}
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <div
                  className="absolute inset-0 w-[200%] bg-gradient-to-r from-transparent via-white/25 to-transparent"
                  style={{ animation: 'cartShimmer 2.5s infinite linear' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Step badge */}
        {milestones.length > 1 && (
          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded-md">
            {step}/{milestones.length}
          </span>
        )}
      </div>

      <style>{`
        @keyframes cartShimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};

export default CartProgressBar;
