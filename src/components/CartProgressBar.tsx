import { useMemo } from 'react';
import { Truck, Gift, Star, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDeliveryPrices, DeliveryTier } from '@/hooks/useDeliveryPrices';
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
}

const CartProgressBar = ({ subtotal }: CartProgressBarProps) => {
  const { deliveryTiers } = useDeliveryPrices();
  const { t, language, dir } = useLanguage();

  const milestones = useMemo(() => {
    const result: Milestone[] = [];
    const sorted = [...deliveryTiers].sort((a, b) => a.minOrderValue - b.minOrderValue);
    const currency = t('currency');

    for (let i = 1; i < sorted.length; i++) {
      const tier = sorted[i];
      const prevTier = sorted[i - 1];
      if (tier.deliveryPrice < prevTier.deliveryPrice) {
        const isFree = tier.deliveryPrice === 0;
        result.push({
          label: isFree ? t('freeDelivery') : `${t('deliveryFee')} ${tier.deliveryPrice.toLocaleString()} ${currency}`,
          description: `${t('whenOrderReaches')} ${tier.minOrderValue.toLocaleString()} ${currency}`,
          threshold: tier.minOrderValue,
          icon: isFree ? <Gift size={16} /> : <Truck size={16} />,
          type: 'delivery',
          benefit: isFree
            ? t('freeDelivery')
            : `${t('saveOnDelivery')} ${(prevTier.deliveryPrice - tier.deliveryPrice).toLocaleString()} ${currency}`,
        });
      }
    }

    return result.sort((a, b) => a.threshold - b.threshold);
  }, [deliveryTiers, language]);

  if (milestones.length === 0) return null;

  // Find the current active milestone (first one not yet reached)
  const currentMilestoneIndex = milestones.findIndex(m => subtotal < m.threshold);
  
  // If all reached, show the last one as completed
  const allReached = currentMilestoneIndex === -1;
  const activeMilestone = allReached ? milestones[milestones.length - 1] : milestones[currentMilestoneIndex];
  const amountToNext = allReached ? 0 : activeMilestone.threshold - subtotal;
  const progressPercent = allReached ? 100 : Math.min((subtotal / activeMilestone.threshold) * 100, 100);

  // Show completed count
  const completedCount = allReached ? milestones.length : currentMilestoneIndex;
  const totalCount = milestones.length;

  return (
    <div dir={dir} className="bg-gradient-to-br from-primary/5 via-accent/10 to-primary/5 border border-primary/15 rounded-2xl p-4 space-y-3">
      {/* Header hint */}
      {!allReached ? (
        <div className="flex items-center gap-2 text-sm">
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/15 text-primary shrink-0">
            {activeMilestone.icon}
          </div>
          <span className="text-foreground font-medium leading-snug">
            {t('addAmount')} <span className="text-primary font-bold">{amountToNext.toLocaleString()} {t('currency')}</span> {t('toGet')}{' '}
            <span className="text-primary font-bold">{activeMilestone.label}</span>
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400 font-medium">
          <Check size={16} />
          <span>🎉 {t('bestDeliveryOffer')}</span>
        </div>
      )}

      {/* Progress bar */}
      <div className="relative">
        <div className="h-2.5 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${
              allReached 
                ? 'bg-green-500' 
                : 'bg-gradient-to-r from-primary via-primary to-primary/80'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Current milestone indicator */}
        {!allReached && (
          <div
            className="absolute top-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{ 
              [dir === 'rtl' ? 'right' : 'left']: '100%',
              transform: 'translate(0, -50%)',
              [dir === 'rtl' ? 'marginRight' : 'marginLeft']: '-14px',
            }}
          >
            <div className="w-7 h-7 rounded-full flex items-center justify-center border-2 bg-background border-muted-foreground/30 text-muted-foreground animate-pulse">
              {activeMilestone.icon}
            </div>
          </div>
        )}
      </div>

      {/* Milestone step indicator */}
      {totalCount > 1 && (
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>{t('milestone')} {completedCount}/{totalCount}</span>
          {!allReached && completedCount > 0 && (
            <span className="text-green-600 dark:text-green-400 flex items-center gap-1">
              <Check size={10} />
              {milestones[completedCount - 1].label}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default CartProgressBar;
