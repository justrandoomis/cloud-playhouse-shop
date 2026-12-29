import { memo } from 'react';
import { Clock3, Heart, ShoppingBag, Plus, SlidersHorizontal, Check } from 'lucide-react';
import type { Product } from '@/types';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/hooks/useAuth';
import { categoryLabel } from '@/lib/categoryLabel';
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
  const { user } = useAuth();
  const { cart, addToCart } = useStore();
  const favorite = isFavorite(product.id);
  const name = productName(product, language).trim();
  const promotion = getProductPromotion(product.id, product.category);
  const stock = stockFor(product);
  const price = catalogPrice(product, promotion?.discountPercentage);

  const quantity = cart.reduce((count, item) =>
    item.product.id === product.id ? count + item.quantity : count, 0);
  const hasOptions = !!product.variants?.length;
  const quickAdd = !!user && !hasOptions && stock > 0 && quantity === 0;
  const action = t(quickAdd ? 'addToCart' : hasOptions ? 'selectOption' : stock <= 0 && product.preorderEnabled ? 'preorder' : 'viewProduct');

  return (
    <article className="product-tile group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card focus-within:border-primary sm:rounded-[22px]">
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
      <div className="flex grow flex-col p-2.5 sm:p-3.5">
        <div className="mb-1 flex min-h-4 flex-wrap items-center justify-between gap-x-1 text-xs font-medium text-muted-foreground">
          <span className="truncate">{categoryLabel(product.category, language)}</span>
          {stock > 0 && stock <= 3 && (
            <span className="text-amber-800 dark:text-[#ffd99a]">
              {language === 'en' ? stock + ' left' : t('onlyLeft') + ' ' + stock}
            </span>
          )}
        </div>
        <h3 className="mb-1 text-[15px] font-bold leading-snug sm:text-[17px]">
          <button className="w-full text-start after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary"
            onClick={() => onViewDetails(product)}>
            <span className="line-clamp-2 break-words"><bdi>{name}</bdi></span>
          </button>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-1">
          <div className="flex min-w-0 flex-col">
            {promotion && <del className="text-xs text-muted-foreground">{catalogPrice(product).toLocaleString()} {t('currency')}</del>}
            <span className="font-extrabold text-primary sm:text-xl">
              <bdi>{price.toLocaleString()}</bdi> <span className="text-xs">{t('currency')}</span>
            </span>
          </div>
          {(stock > 0 || product.preorderEnabled) && (
            <button className="product-action relative z-10 grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"
              title={action} aria-label={action + ' · ' + name}
              onClick={() => quickAdd ? addToCart(product) : onViewDetails(product)}>
              {quantity ? <Check size={19} /> : hasOptions ? <SlidersHorizontal size={17} /> : <ShoppingBag size={18} />}
              {quickAdd && <Plus size={12} strokeWidth={3} className="absolute end-0.5 top-0.5 rounded-full bg-primary" />}
            </button>
          )}
          <span className="sr-only" role="status">{quantity > 0 && name + ' · ' + t('inCart') + ' ' + quantity}</span>
        </div>
      </div>
      <button type="button" aria-pressed={favorite} aria-label={t('favorites') + ' · ' + name}
        onClick={() => toggleFavorite(product.id)}
        className="absolute right-2 top-2 z-10 grid size-10 place-items-center rounded-full bg-white/95 text-slate-800 shadow-sm hover:text-rose-600 aria-pressed:text-rose-600">
        <Heart size={18} className={favorite ? 'fill-current' : ''} />
      </button>
    </article>
  );
}

export default memo(ProductCard);
