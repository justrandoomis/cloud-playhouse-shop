import { Product } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Heart, Loader2 } from 'lucide-react';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
import { useProductTranslation } from '@/hooks/useProductTranslation';
import { getOptimizedImageUrl, generateSrcSet, PRODUCT_IMAGE_SIZES } from '@/lib/imageOptimization';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
}

const ProductCard = ({ product, onViewDetails }: ProductCardProps) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { language, t } = useLanguage();
  const isFav = isFavorite(product.id);
  
  // Use auto-translation hook
  const { translatedName, translatedDescription, isTranslating } = useProductTranslation(product, language);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(product.id);
  };

  return (
    <Card 
      className="group cursor-pointer overflow-hidden bg-card hover:shadow-cloud-lg transition-all duration-300 hover:-translate-y-1 border-border/50"
      onClick={() => onViewDetails(product)}
      style={{
        borderRadius: '30px 30px 60% 60% / 30px 30px 40px 40px',
      }}
    >
      <div className="relative overflow-hidden aspect-square bg-secondary/20">
        <img
          src={getOptimizedImageUrl(product.image, PRODUCT_IMAGE_SIZES.card)}
          srcSet={generateSrcSet(product.image, [100, 150, 200])}
          sizes="(max-width: 640px) 100px, (max-width: 768px) 150px, 200px"
          alt={product.name}
          width={200}
          height={200}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            // Fallback to original URL if optimization fails
            const target = e.target as HTMLImageElement;
            if (target.src !== product.image) {
              target.src = product.image || '/placeholder.svg';
              target.srcset = '';
            }
          }}
        />
        
        {/* Out of stock badge only */}
        {product.stock === 0 && (
          <div 
            className="absolute top-3 left-3 bg-destructive/90 text-destructive-foreground text-xs px-3 py-1"
            style={{
              borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
            }}
          >
            {t('outOfStock')}
          </div>
        )}
      </div>
      
      <CardContent className="p-2 sm:p-4 relative z-10 -mt-2">
        <div className="mb-1 sm:mb-2">
          <span 
            className="text-[10px] sm:text-xs text-muted-foreground bg-secondary px-1.5 sm:px-2 py-0.5 sm:py-1"
            style={{
              borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
            }}
          >
            {product.category}
          </span>
        </div>
        
        <h3 className="font-bold text-sm sm:text-lg text-foreground mb-1 sm:mb-2 line-clamp-1 group-hover:text-primary transition-colors flex items-center gap-1">
          {isTranslating && <Loader2 className="w-3 h-3 animate-spin" />}
          {translatedName}
        </h3>
        
        <p className="text-muted-foreground text-xs sm:text-sm mb-2 sm:mb-3 line-clamp-2 hidden sm:block">
          {translatedDescription}
        </p>

        {/* Stock info at bottom */}
        {product.stock > 0 && product.stock < 10 && (
          <div className="mb-2 text-xs text-warning font-medium">
            {t('onlyLeft')} {product.stock}
          </div>
        )}
        
        <div className="flex items-center justify-between gap-1">
          <span className="text-sm sm:text-xl font-bold text-primary">
            {product.price.toLocaleString()} <span className="text-[10px] sm:text-sm">{t('currency')}</span>
          </span>
          
          <Button 
            size="sm" 
            variant={isFav ? "default" : "outline"}
            onClick={handleFavoriteClick}
            className="gap-1 sm:gap-2 px-2 sm:px-3 h-7 sm:h-9 text-xs sm:text-sm"
            style={{
              borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
            }}
          >
            <Heart 
              size={14} 
              className={`sm:w-4 sm:h-4 ${isFav ? 'fill-current' : ''}`} 
            />
            <span className="hidden sm:inline">{isFav ? t('favorite') : t('addFavorite')}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProductCard;
