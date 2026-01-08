import { Product } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Heart } from 'lucide-react';
import { useFavorites } from '@/hooks/useFavorites';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
}

const ProductCard = ({ product, onViewDetails }: ProductCardProps) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const isFav = isFavorite(product.id);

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
      <div className="relative overflow-hidden aspect-square">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        
        {/* Cloud-shaped bottom transition */}
        <div 
          className="absolute -bottom-1 left-0 right-0 h-8 bg-card"
          style={{
            borderRadius: '100% 100% 0 0 / 100% 100% 0 0',
          }}
        />
        
        {/* Stock badge */}
        {product.stock < 10 && product.stock > 0 && (
          <div 
            className="absolute top-3 left-3 bg-warning/90 text-warning-foreground text-xs px-3 py-1"
            style={{
              borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
            }}
          >
            متبقي {product.stock} فقط
          </div>
        )}
        
        {product.stock === 0 && (
          <div 
            className="absolute top-3 left-3 bg-destructive/90 text-destructive-foreground text-xs px-3 py-1"
            style={{
              borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
            }}
          >
            نفد المخزون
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
        
        <h3 className="font-bold text-sm sm:text-lg text-foreground mb-1 sm:mb-2 line-clamp-1 group-hover:text-primary transition-colors">
          {product.name}
        </h3>
        
        <p className="text-muted-foreground text-xs sm:text-sm mb-2 sm:mb-4 line-clamp-2 hidden sm:block">
          {product.description}
        </p>
        
        <div className="flex items-center justify-between gap-1">
          <span className="text-sm sm:text-xl font-bold text-primary">
            {product.price.toLocaleString()} <span className="text-[10px] sm:text-sm">د.ع</span>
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
            <span className="hidden sm:inline">{isFav ? 'مفضل' : 'المفضلة'}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProductCard;
