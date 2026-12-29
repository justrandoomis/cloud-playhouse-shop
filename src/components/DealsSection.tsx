import { Flame, Star } from 'lucide-react';
import type { Product } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { catalogPrice, productName } from '@/lib/catalog';
import { getOptimizedImageUrl, PRODUCT_IMAGE_SIZES, imageFallback } from '@/lib/imageOptimization';

interface DealsSectionProps {
  products: Product[];
  onSelectCategory: (category: string | null) => void;
  onViewDetails: (product: Product) => void;
}

const groups = [
  { type: 'super_deals', label: 'deals', icon: Flame },
  { type: 'choice', label: 'choice', icon: Star },
] as const;

export default function DealsSection({ products, onSelectCategory, onViewDetails }: DealsSectionProps) {
  const { t, language } = useLanguage();
  const { getProductPromotion } = useSharedPromotions();
  return (
    <div className="my-4 flex flex-wrap gap-4">
      {groups.map(({ type, label, icon: Icon }) => {
        const items = products.filter(product => product.dealType === type);
        if (!items.length) return null;
        return (
          <section key={type} className="min-w-0 flex-[1_1_22rem] rounded-2xl border bg-card p-4">
            <h2 className="mb-3 font-bold text-primary">
              <button className="flex w-full items-center gap-2" onClick={() => onSelectCategory(type + '_filter')}>
                <Icon size={18} /> {t(label)} <span className="ms-auto text-sm">{t('showMore')}</span>
              </button>
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {items.map(item => {
                const promo = getProductPromotion(item.id, item.category);
                return (
                  <button key={item.id} className="w-32 shrink-0 text-start" onClick={() => onViewDetails(item)}>
                    <img className="mb-2 aspect-square w-full rounded-xl object-cover" loading="lazy" alt=""
                      src={getOptimizedImageUrl(item.image, PRODUCT_IMAGE_SIZES.card)}
                      onError={e => imageFallback(e.currentTarget, item.image)} />
                    <span className="block truncate text-sm">{productName(item, language)}</span>
                    <span className="text-sm font-bold text-primary">{catalogPrice(item, promo?.discountPercentage).toLocaleString()} {t('currency')}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
