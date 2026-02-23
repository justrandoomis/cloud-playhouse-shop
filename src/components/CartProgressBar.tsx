import { useMemo } from 'react';
import { Truck, Percent, Check, Zap, Crown } from 'lucide-react';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { useDiscountTiers } from '@/hooks/useDiscountTiers';
import { useLanguage } from '@/context/LanguageContext';

interface CartProgressBarProps {
  subtotal: number;
}

interface DeliveryMilestone {
  threshold: number;
  oldPrice: number;
  newPrice: number;
}

interface DiscountMilestone {
  threshold: number;
  percentage: number;
  fixed: number;
}

const CartProgressBar = ({ subtotal }: CartProgressBarProps) => {
  const { deliveryTiers } = useDeliveryPrices();
  const { discountTiers } = useDiscountTiers();
  const { t, language, dir } = useLanguage();

  const deliveryMilestones = useMemo(() => {
    const result: DeliveryMilestone[] = [];
    const sorted = [...deliveryTiers].sort((a, b) => a.minOrderValue - b.minOrderValue);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].deliveryPrice < sorted[i - 1].deliveryPrice) {
        result.push({
          threshold: sorted[i].minOrderValue,
          oldPrice: sorted[i - 1].deliveryPrice,
          newPrice: sorted[i].deliveryPrice,
        });
      }
    }
    return result;
  }, [deliveryTiers]);

  const discountMilestones = useMemo(() => {
    return discountTiers
      .filter(t => t.isActive)
      .map(t => ({
        threshold: t.minOrderValue,
        percentage: t.discountPercentage,
        fixed: t.discountFixed,
      }))
      .sort((a, b) => a.threshold - b.threshold);
  }, [discountTiers]);

  if (deliveryMilestones.length === 0 && discountMilestones.length === 0) return null;

  const currency = t('currency');

  // Find next delivery milestone
  const nextDelivery = deliveryMilestones.find(m => subtotal < m.threshold);
  const deliveryReached = !nextDelivery && deliveryMilestones.length > 0;
  const activeDelivery = deliveryReached ? deliveryMilestones[deliveryMilestones.length - 1] : nextDelivery;
  const deliveryProgress = !activeDelivery ? 0 : deliveryReached ? 100 : Math.min((subtotal / activeDelivery.threshold) * 100, 100);
  const deliveryRemaining = !activeDelivery ? 0 : deliveryReached ? 0 : activeDelivery.threshold - subtotal;

  // Find next discount milestone
  const nextDiscount = discountMilestones.find(m => subtotal < m.threshold);
  const discountReached = !nextDiscount && discountMilestones.length > 0;
  const activeDiscount = discountReached ? discountMilestones[discountMilestones.length - 1] : nextDiscount;
  const discountProgress = !activeDiscount ? 0 : discountReached ? 100 : Math.min((subtotal / activeDiscount.threshold) * 100, 100);
  const discountRemaining = !activeDiscount ? 0 : discountReached ? 0 : activeDiscount.threshold - subtotal;

  const hasDelivery = deliveryMilestones.length > 0;
  const hasDiscount = discountMilestones.length > 0;

  return (
    <div dir={dir} className="space-y-2">
      {/* Delivery Milestone */}
      {hasDelivery && activeDelivery && (
        <div className={`relative rounded-xl border overflow-hidden transition-all duration-500 ${
          deliveryReached 
            ? 'border-emerald-500/30 bg-emerald-500/5' 
            : 'border-border/40 bg-card/90 backdrop-blur-sm'
        }`}>
          <div className="px-3 py-2.5 flex items-center gap-2.5">
            {/* Icon */}
            <div className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-500 ${
              deliveryReached 
                ? 'bg-emerald-500/15 text-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.3)]' 
                : 'bg-sky-500/15 text-sky-500'
            }`}>
              {deliveryReached ? (
                <Check size={16} strokeWidth={3} className="animate-[bounceIn_0.5s_ease-out]" />
              ) : (
                <Truck size={15} className="animate-[truckBounce_2s_ease-in-out_infinite]" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-1.5">
              {deliveryReached ? (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Zap size={12} className="animate-pulse" />
                  {t('deliveryDiscountUnlocked')}
                </p>
              ) : (
                <p className="text-xs leading-tight">
                  <span className="text-muted-foreground">{t('addAmount')} </span>
                  <span className="font-bold text-sky-500">{deliveryRemaining.toLocaleString()} {currency}</span>
                  <span className="text-muted-foreground"> {t('toGet')} </span>
                  <span className="font-semibold text-sky-600 dark:text-sky-400">{t('deliveryDiscount')}</span>
                </p>
              )}

              {/* Before/After Price Display */}
              <div className="flex items-center gap-2">
                {/* Progress bar */}
                <div className="flex-1 h-1.5 bg-muted/40 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out relative ${
                      deliveryReached
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-sky-500 to-blue-400'
                    }`}
                    style={{ width: `${deliveryProgress}%` }}
                  >
                    <div className="absolute inset-0 overflow-hidden rounded-full">
                      <div className="absolute inset-0 w-[200%] bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite_linear]" />
                    </div>
                  </div>
                </div>

                {/* Price badge */}
                <div className={`shrink-0 flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md transition-all duration-500 ${
                  deliveryReached 
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                    : 'bg-muted/50 text-muted-foreground'
                }`}>
                  <span className="line-through opacity-60 text-[9px]">{activeDelivery.oldPrice.toLocaleString()}</span>
                  <span className="font-bold">{activeDelivery.newPrice === 0 ? (t('free') || 'مجاني') : activeDelivery.newPrice.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Discount Milestone */}
      {hasDiscount && activeDiscount && (
        <div className={`relative rounded-xl border overflow-hidden transition-all duration-500 ${
          discountReached 
            ? 'border-amber-500/30 bg-amber-500/5' 
            : 'border-border/40 bg-card/90 backdrop-blur-sm'
        }`}>
          <div className="px-3 py-2.5 flex items-center gap-2.5">
            {/* Icon */}
            <div className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-500 ${
              discountReached 
                ? 'bg-amber-500/15 text-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.3)]' 
                : 'bg-amber-500/10 text-amber-500'
            }`}>
              {discountReached ? (
                <Crown size={16} className="animate-[bounceIn_0.5s_ease-out] fill-amber-500/20" />
              ) : (
                <Percent size={15} className="animate-[pulse_3s_ease-in-out_infinite]" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-1.5">
              {discountReached ? (
                <p className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Zap size={12} className="animate-pulse" />
                  {t('extraDiscountUnlocked')}
                  <span className="text-amber-500">
                    {activeDiscount.percentage > 0 
                      ? `${activeDiscount.percentage}%` 
                      : `${activeDiscount.fixed.toLocaleString()} ${currency}`}
                  </span>
                </p>
              ) : (
                <p className="text-xs leading-tight">
                  <span className="text-muted-foreground">{t('addAmount')} </span>
                  <span className="font-bold text-amber-500">{discountRemaining.toLocaleString()} {currency}</span>
                  <span className="text-muted-foreground"> {t('toGet')} </span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">{t('extraDiscount')} {activeDiscount.percentage > 0 ? `${activeDiscount.percentage}%` : `${activeDiscount.fixed.toLocaleString()} ${currency}`}</span>
                </p>
              )}

              {/* Progress bar */}
              <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out relative ${
                    discountReached
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-amber-500 to-orange-400'
                  }`}
                  style={{ width: `${discountProgress}%` }}
                >
                  <div className="absolute inset-0 overflow-hidden rounded-full">
                    <div className="absolute inset-0 w-[200%] bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite_linear]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes truckBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-2px); }
        }
        @keyframes bounceIn {
          0% { transform: scale(0); }
          60% { transform: scale(1.2); }
          100% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
};

export default CartProgressBar;
