import { Product } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Cloud } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
}

const ProductCard = ({ product, onViewDetails }: ProductCardProps) => {
  const { addToCart } = useStore();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product);
  };

  return (
    <Card 
      className="group cursor-pointer overflow-hidden bg-card hover:shadow-cloud-lg transition-all duration-300 hover:-translate-y-1 border-border/50"
      onClick={() => onViewDetails(product)}
    >
      <div className="relative overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
        />
        
        {/* Cloud overlay decoration */}
        <div className="absolute -bottom-4 left-0 right-0 flex justify-center opacity-80">
          <Cloud 
            size={100} 
            className="text-card fill-card" 
            strokeWidth={0}
          />
        </div>
        
        {/* Stock badge */}
        {product.stock < 10 && product.stock > 0 && (
          <div className="absolute top-3 left-3 bg-warning/90 text-warning-foreground text-xs px-2 py-1 rounded-full">
            متبقي {product.stock} فقط
          </div>
        )}
        
        {product.stock === 0 && (
          <div className="absolute top-3 left-3 bg-destructive/90 text-destructive-foreground text-xs px-2 py-1 rounded-full">
            نفد المخزون
          </div>
        )}
      </div>
      
      <CardContent className="p-4 relative z-10">
        <div className="mb-2">
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-full">
            {product.category}
          </span>
        </div>
        
        <h3 className="font-bold text-lg text-foreground mb-2 line-clamp-1 group-hover:text-primary transition-colors">
          {product.name}
        </h3>
        
        <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
          {product.description}
        </p>
        
        <div className="flex items-center justify-between">
          <span className="text-xl font-bold text-primary">
            {product.price} ر.س
          </span>
          
          <Button 
            size="sm" 
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className="gap-2"
          >
            <ShoppingCart size={16} />
            أضف
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProductCard;
