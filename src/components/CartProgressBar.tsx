import { useMemo } from 'react';
import { Truck, Percent, Check, Zap } from 'lucide-react';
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
  reached: boolean;
}

const CartProgressBar = ({ subtotal }: CartProgressBarProps) => {
  const { deliveryTiers } = useDeliveryPrices();
  const { discountTiers } = useDiscountTiers();
  const { t, language, dir } = useLanguage();

  const milestones = useMemo(() => {
    const result: Milestone[] = [];
    const currency = t('currency');

    const sorted = [...deliveryTiers].sort((a, b) => a.minOrderValue - b.minOrderValue);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].deliveryPrice < sorted[i - 1].deliveryPrice) {
        const isFree = sorted[i].deliveryPrice === 0;
        result.push({
          label: isFree ? t('freeDelivery') : `${t('deliveryDiscount')}`,
          threshold: sorted[i].minOrderValue,
          type: 'delivery',
          icon: <Truck size={13} />,
          reached: subtotal >= sorted[i].minOrderValue,
        });
      }
    }

    for (const tier of discountTiers) {
      if (!tier.isActive) continue;
      result.push({
        label: tier.discountPercentage > 0
          ? `${t('extraDiscount')} ${tier.discountPercentage}%`
          : `${t('extraDiscount')} ${tier.discountFixed.toLocaleString()} ${currency}`,
        threshold: tier.minOrderValue,
        type: 'discount',
        icon: <Percent size={13} />,
        reached: subtotal >= tier.minOrderValue,
      });
    }

    return result.sort((a, b) => a.threshold - b.threshold);
  }, [deliveryTiers, discountTiers, language, subtotal]);

  if (milestones.length === 0) return null;

  const currency = t('currency');
  const nextIndex = milestones.findIndex(m => !m.reached);
  const allReached = nextIndex === -1;
  const active = allReached ? milestones[milestones.length - 1] : milestones[nextIndex];
  const remaining = allReached ? 0 : active.threshold - subtotal;

  // Overall progress across all milestones
  const reachedCount = milestones.filter(m => m.reached).length;
  const overallProgress = allReached ? 100 : ((reachedCount + (subtotal / active.threshold)) / milestones.length) * 100;
  const clampedProgress = Math.min(overallProgress, 100);

  return (
    <div dir={dir} className="rounded-xl border border-border/40 bg-card/90 backdrop-blur-sm overflow-hidden">
      <div className="px-3 py-2.5 space-y-2">
        {/* Status text */}
        {allReached ? (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-emerald-500/15 flex items-center justify-center">
              <Check size={14} strokeWidth={3} className="text-emerald-500" />
            </div>
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Zap size={11} className="animate-pulse" />
              {t('allOffersUnlocked')}
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
              active.type === 'discount' ? 'bg-amber-500/15 text-amber-500' : 'bg-sky-500/15 text-sky-500'
            }`}>
              {active.icon}
            </div>
            <p className="text-xs leading-tight truncate">
              <span className="text-muted-foreground">{t('addAmount')} </span>
              <span className={`font-bold ${active.type === 'discount' ? 'text-amber-500' : 'text-sky-500'}`}>
                {remaining.toLocaleString()} {currency}
              </span>
              <span className="text-muted-foreground"> {t('toGet')} </span>
              <span className={`font-semibold ${active.type === 'discount' ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'}`}>
                {active.label}
              </span>
            </p>
          </div>
        )}

        {/* Combined progress bar with milestone dots */}
        <div className="relative">
          <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out relative ${
                allReached
                  ? 'bg-emerald-500'
                  : active.type === 'discount'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                    : 'bg-gradient-to-r from-sky-500 to-blue-400'
              }`}
              style={{ width: `${clampedProgress}%` }}
            >
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <div className="absolute inset-0 w-[200%] bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite_linear]" />
              </div>
            </div>
          </div>

          {/* Milestone dots */}
          {milestones.length > 1 && milestones.map((m, i) => {
            const pos = ((i + 1) / milestones.length) * 100;
            return (
              <div
                key={i}
                className={`absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 transition-all duration-500 ${
                  m.reached
                    ? 'bg-emerald-500 border-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.5)]'
                    : 'bg-background border-muted-foreground/30'
                }`}
                style={{ [dir === 'rtl' ? 'right' : 'left']: `calc(${pos}% - 5px)` }}
                title={m.label}
              />
            );
          })}
        </div>

        {/* Milestone labels row */}
        {milestones.length > 1 && (
          <div className="flex items-center justify-between gap-1">
            {milestones.map((m, i) => (
              <div key={i} className={`flex items-center gap-1 text-[10px] transition-colors duration-300 ${
                m.reached ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-muted-foreground'
              }`}>
                {m.reached ? <Check size={10} strokeWidth={3} /> : m.icon}
                <span className="truncate max-w-[80px]">{m.threshold.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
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
