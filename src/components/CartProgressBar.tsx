import { useMemo } from 'react';
import { Truck, Gift, Star, Check } from 'lucide-react';
import { useDeliveryPrices, DeliveryTier } from '@/hooks/useDeliveryPrices';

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

  const milestones = useMemo(() => {
    const result: Milestone[] = [];

    // Sort tiers ascending by minOrderValue
    const sorted = [...deliveryTiers].sort((a, b) => a.minOrderValue - b.minOrderValue);

    // Skip the first tier (it's the base), show meaningful thresholds
    for (let i = 1; i < sorted.length; i++) {
      const tier = sorted[i];
      const prevTier = sorted[i - 1];
      if (tier.deliveryPrice < prevTier.deliveryPrice) {
        result.push({
          label: tier.deliveryPrice === 0 ? 'توصيل مجاني!' : `توصيل ${tier.deliveryPrice.toLocaleString()} د.ع`,
          description: `عند الطلب بـ ${tier.minOrderValue.toLocaleString()} د.ع`,
          threshold: tier.minOrderValue,
          icon: tier.deliveryPrice === 0 ? <Gift size={16} /> : <Truck size={16} />,
          type: 'delivery',
          benefit: tier.deliveryPrice === 0
            ? 'توصيل مجاني'
            : `وفّر ${(prevTier.deliveryPrice - tier.deliveryPrice).toLocaleString()} د.ع بالتوصيل`,
        });
      }
    }

    return result.sort((a, b) => a.threshold - b.threshold);
  }, [deliveryTiers]);

  if (milestones.length === 0) return null;

  // Find the max threshold for the bar
  const maxThreshold = milestones[milestones.length - 1].threshold;
  const progressPercent = Math.min((subtotal / maxThreshold) * 100, 100);

  // Find next milestone
  const nextMilestone = milestones.find(m => subtotal < m.threshold);
  const amountToNext = nextMilestone ? nextMilestone.threshold - subtotal : 0;

  return (
    <div className="bg-gradient-to-br from-primary/5 via-accent/10 to-primary/5 border border-primary/15 rounded-2xl p-4 space-y-4">
      {/* Header hint */}
      {nextMilestone ? (
        <div className="flex items-center gap-2 text-sm">
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/15 text-primary">
            <Star size={14} />
          </div>
          <span className="text-foreground font-medium">
            أضف <span className="text-primary font-bold">{amountToNext.toLocaleString()} د.ع</span> للحصول على{' '}
            <span className="text-primary font-bold">{nextMilestone.label}</span>
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400 font-medium">
          <Check size={16} />
          <span>🎉 حصلت على أفضل عرض توصيل!</span>
        </div>
      )}

      {/* Progress bar */}
      <div className="relative">
        <div className="h-2.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary via-primary to-primary/80 rounded-full transition-all duration-700 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Milestone dots */}
        <div className="relative mt-1">
          {milestones.map((milestone, index) => {
            const position = (milestone.threshold / maxThreshold) * 100;
            const reached = subtotal >= milestone.threshold;

            return (
              <div
                key={index}
                className="absolute -translate-x-1/2 flex flex-col items-center"
                style={{ left: `${position}%`, top: '-18px' }}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                    reached
                      ? 'bg-primary border-primary text-primary-foreground shadow-md shadow-primary/30 scale-110'
                      : 'bg-background border-muted-foreground/30 text-muted-foreground'
                  }`}
                >
                  {reached ? <Check size={14} /> : milestone.icon}
                </div>
                <div className="mt-2 text-center whitespace-nowrap">
                  <p className={`text-[10px] font-bold ${reached ? 'text-primary' : 'text-muted-foreground'}`}>
                    {milestone.label}
                  </p>
                  <p className="text-[9px] text-muted-foreground">
                    {milestone.threshold.toLocaleString()} د.ع
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Spacer for milestone labels */}
      <div className="h-6" />
    </div>
  );
};

export default CartProgressBar;
