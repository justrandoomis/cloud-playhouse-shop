import { useMemo } from 'react';
import { Truck, Gift, Star, Check, Sparkles, Zap, Crown } from 'lucide-react';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { useDiscountTiers } from '@/hooks/useDiscountTiers';
import { useLanguage } from '@/context/LanguageContext';

interface CartProgressBarProps {
  subtotal: number;
}

interface Milestone {
  label: string;
  description: string;
  threshold: number;
  icon: React.ReactNode;
  type: 'delivery' | 'discount';
  benefit: string;
  color: string;
}

const CartProgressBar = ({ subtotal }: CartProgressBarProps) => {
  const { deliveryTiers } = useDeliveryPrices();
  const { discountTiers } = useDiscountTiers();
  const { t, language, dir } = useLanguage();

  const milestones = useMemo(() => {
    const result: Milestone[] = [];
    const currency = t('currency');

    // Delivery milestones
    const sortedDelivery = [...deliveryTiers].sort((a, b) => a.minOrderValue - b.minOrderValue);
    for (let i = 1; i < sortedDelivery.length; i++) {
      const tier = sortedDelivery[i];
      const prevTier = sortedDelivery[i - 1];
      if (tier.deliveryPrice < prevTier.deliveryPrice) {
        const isFree = tier.deliveryPrice === 0;
        result.push({
          label: isFree ? t('freeDelivery') : `${t('deliveryFee')} ${tier.deliveryPrice.toLocaleString()} ${currency}`,
          description: `${t('whenOrderReaches')} ${tier.minOrderValue.toLocaleString()} ${currency}`,
          threshold: tier.minOrderValue,
          icon: isFree ? <Gift size={14} /> : <Truck size={14} />,
          type: 'delivery',
          benefit: isFree
            ? t('freeDelivery')
            : `${t('saveOnDelivery')} ${(prevTier.deliveryPrice - tier.deliveryPrice).toLocaleString()} ${currency}`,
          color: isFree ? 'text-emerald-500' : 'text-sky-500',
        });
      }
    }

    // Discount milestones
    for (const tier of discountTiers) {
      if (!tier.isActive) continue;
      const discountLabel = tier.discountPercentage > 0
        ? `${t('discount')} ${tier.discountPercentage}%`
        : `${t('discount')} ${tier.discountFixed.toLocaleString()} ${currency}`;
      result.push({
        label: discountLabel,
        description: `${t('whenOrderReaches')} ${tier.minOrderValue.toLocaleString()} ${currency}`,
        threshold: tier.minOrderValue,
        icon: tier.discountPercentage >= 10 ? <Crown size={14} /> : <Sparkles size={14} />,
        type: 'discount',
        benefit: discountLabel,
        color: 'text-amber-500',
      });
    }

    return result.sort((a, b) => a.threshold - b.threshold);
  }, [deliveryTiers, discountTiers, language]);

  if (milestones.length === 0) return null;

  const currentMilestoneIndex = milestones.findIndex(m => subtotal < m.threshold);
  const allReached = currentMilestoneIndex === -1;
  const activeMilestone = allReached ? milestones[milestones.length - 1] : milestones[currentMilestoneIndex];
  const amountToNext = allReached ? 0 : activeMilestone.threshold - subtotal;
  const progressPercent = allReached ? 100 : Math.min((subtotal / activeMilestone.threshold) * 100, 100);
  const completedCount = allReached ? milestones.length : currentMilestoneIndex;
  const totalCount = milestones.length;

  const gradientClass = allReached
    ? 'from-emerald-500 to-emerald-400'
    : activeMilestone.type === 'discount'
      ? 'from-amber-500 via-orange-500 to-amber-400'
      : 'from-sky-500 via-primary to-sky-400';

  const iconBgClass = allReached
    ? 'bg-emerald-500/15 text-emerald-500'
    : activeMilestone.type === 'discount'
      ? 'bg-amber-500/15 text-amber-500'
      : 'bg-sky-500/15 text-sky-500';

  return (
    <div dir={dir} className="relative overflow-hidden border border-border/50 rounded-2xl p-4 space-y-3 bg-card/80 backdrop-blur-sm">
      {/* Decorative background shimmer */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className={`absolute -top-1/2 -right-1/2 w-full h-full rounded-full opacity-[0.04] bg-gradient-to-br ${gradientClass} blur-3xl`}
          style={{ animation: 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}
        />
      </div>

      {/* Header */}
      <div className="relative flex items-center gap-2.5">
        {!allReached ? (
          <>
            <div className={`flex items-center justify-center w-8 h-8 rounded-xl ${iconBgClass} shrink-0`}
              style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}
            >
              {activeMilestone.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground leading-snug">
                {t('addAmount')}{' '}
                <span className={`font-bold ${activeMilestone.color}`}>
                  {amountToNext.toLocaleString()} {t('currency')}
                </span>{' '}
                {t('toGet')}{' '}
                <span className={`font-bold ${activeMilestone.color}`}>
                  {activeMilestone.label}
                </span>
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 shrink-0">
              <Check size={16} strokeWidth={3} />
            </div>
            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              🎉 {t('allOffersUnlocked')}
            </p>
          </>
        )}
      </div>

      {/* Progress bar */}
      <div className="relative">
        <div className="h-2 bg-muted/60 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${gradientClass} transition-all duration-1000 ease-out relative`}
            style={{ width: `${progressPercent}%` }}
          >
            {/* Shimmer effect on progress */}
            <div className="absolute inset-0 overflow-hidden rounded-full">
              <div
                className="absolute inset-0 w-[200%] bg-gradient-to-r from-transparent via-white/30 to-transparent"
                style={{ animation: 'shimmer 2s infinite linear' }}
              />
            </div>
          </div>
        </div>

        {/* Milestone dots on the bar */}
        {totalCount > 1 && milestones.map((m, i) => {
          const dotPosition = allReached
            ? ((m.threshold / activeMilestone.threshold) * 100)
            : Math.min((m.threshold / activeMilestone.threshold) * 100, 100);
          if (!allReached && i > currentMilestoneIndex) return null;
          const isCompleted = subtotal >= m.threshold;
          return (
            <div
              key={i}
              className="absolute top-1/2 -translate-y-1/2"
              style={{
                [dir === 'rtl' ? 'right' : 'left']: `${Math.min(dotPosition, 97)}%`,
                transform: `translateY(-50%)`,
              }}
            >
              <div className={`w-3 h-3 rounded-full border-2 transition-all duration-500 ${
                isCompleted
                  ? 'bg-white border-emerald-500 scale-100'
                  : 'bg-muted border-muted-foreground/30 scale-75'
              }`} />
            </div>
          );
        })}
      </div>

      {/* Step indicator + last completed */}
      {totalCount > 1 && (
        <div className="relative flex items-center justify-between text-[10px] text-muted-foreground">
          <div className="flex items-center gap-1">
            <Zap size={10} className={activeMilestone.color} />
            <span>{t('milestone')} {completedCount}/{totalCount}</span>
          </div>
          {!allReached && completedCount > 0 && (
            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Check size={10} strokeWidth={3} />
              {milestones[completedCount - 1].label}
            </span>
          )}
        </div>
      )}

      {/* Shimmer keyframe style */}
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
