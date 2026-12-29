import { memo } from 'react';
import { Clock3, Heart } from 'lucide-react';
import type { Product } from '@/types';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { catalogPrice, productName, stockFor } from '@/lib/catalog';
import { generateSrcSet, getOptimizedImageUrl, PRODUCT_IMAGE_SIZES } from '@/lib/imageOptimization';
import ProgressiveImage from './ProgressiveImage';
import PromotionRibbon from './PromotionRibbon';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
}

function ProductCard({ product, onViewDetails }: ProductCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { language, t } = useLanguage();
  const { getProductPromotion } = useSharedPromotions();
  const favorite = isFavorite(product.id);
  const name = productName(product, language);
  const promotion = getProductPromotion(product.id, product.category);
  const stock = stockFor(product);
  const price = catalogPrice(product, promotion?.discountPercentage);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-colors hover:border-primary/70 focus-within:border-primary sm:rounded-3xl">
      <div className="relative aspect-square overflow-hidden">
        <ProgressiveImage src={getOptimizedImageUrl(product.image, PRODUCT_IMAGE_SIZES.card)}
          original={product.image} srcSet={generateSrcSet(product.image, [200, 300, 480]) || undefined}
          alt="" width={360} height={360}
          className="size-full transition-transform duration-500 group-hover:scale-105" />
        {promotion && <PromotionRibbon promotion={promotion} />}
        {stock <= 0 && (
          <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-full bg-slate-950/90 px-2 py-1 text-xs font-bold text-white">
            {product.preorderEnabled && <Clock3 size={13} />}
            {t(product.preorderEnabled ? 'preorder' : 'outOfStock')}
          </span>
        )}
      </div>
      <div className="flex grow flex-col p-3 sm:p-4">
        <h3 className="mb-2 text-sm font-bold leading-snug sm:text-base">
          <button className="w-full text-start after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary"
            onClick={() => onViewDetails(product)}>
            <span className="line-clamp-2 break-words"><bdi>{name}</bdi></span>
          </button>
        </h3>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2">
          <span className="font-extrabold text-primary sm:text-lg">
            {price.toLocaleString()} <span className="text-xs">{t('currency')}</span>
          </span>
          {promotion && <del className="text-xs text-muted-foreground">{catalogPrice(product).toLocaleString()} {t('currency')}</del>}
          {!promotion && stock > 0 && stock < 10 && (
            <span className="text-xs font-medium text-muted-foreground">{language === 'en' ? stock + ' left' : t('onlyLeft') + ' ' + stock}</span>
          )}
        </div>
      </div>
      <button type="button" aria-pressed={favorite} aria-label={t('favorites') + ' · ' + name}
        onClick={() => toggleFavorite(product.id)}
        className="absolute right-2 top-2 z-10 grid size-9 place-items-center rounded-full bg-white/95 text-slate-800 shadow-sm hover:text-rose-600 aria-pressed:text-rose-600">
        <Heart size={18} className={favorite ? 'fill-current' : ''} />
      </button>
    </article>
  );
}

export default memo(ProductCard);
