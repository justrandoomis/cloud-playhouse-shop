import { Promotion } from '@/hooks/usePromotions';

interface PromotionRibbonProps {
  promotion: Promotion;
}

const PromotionRibbon = ({ promotion }: PromotionRibbonProps) => {
  return (
    <div className="absolute top-0 left-0 z-20 overflow-hidden w-24 h-24 pointer-events-none">
      <div
        className="absolute text-white text-[8px] sm:text-[9px] font-bold text-center leading-tight whitespace-nowrap"
        style={{
          background: `linear-gradient(135deg, ${promotion.ribbonColor}, ${promotion.ribbonColor}dd)`,
          width: '120px',
          padding: '4px 0',
          top: '16px',
          left: '-30px',
          transform: 'rotate(-45deg)',
          boxShadow: `0 2px 8px ${promotion.ribbonColor}40`,
          textShadow: '0 1px 2px rgba(0,0,0,0.3)',
          letterSpacing: '0.5px',
        }}
      >
        ✨ {promotion.ribbonText} ✨
      </div>
    </div>
  );
};

export default PromotionRibbon;
