import { useState, useEffect, useRef } from 'react';
import { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Minus, Plus, ChevronDown } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

interface ProductSheetProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

const ProductSheet = ({ product, isOpen, onClose }: ProductSheetProps) => {
  const { addToCart, cart, updateCartQuantity } = useStore();
  const [isClosing, setIsClosing] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);

  const cartItem = product ? cart.find((item) => item.product.id === product.id) : null;
  const quantity = cartItem?.quantity || 0;

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      setDragY(0);
      onClose();
    }, 300);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const currentY = e.touches[0].clientY;
    const diff = currentY - startY.current;
    if (diff > 0) {
      setDragY(diff);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    if (dragY > 150) {
      handleClose();
    } else {
      setDragY(0);
    }
  };

  const handleAddToCart = () => {
    if (product) {
      addToCart(product);
    }
  };

  const handleUpdateQuantity = (newQuantity: number) => {
    if (product) {
      updateCartQuantity(product.id, newQuantity);
    }
  };

  if (!isOpen || !product) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm ${
        isClosing ? 'animate-fade-out' : 'animate-fade-in'
      }`}
      onClick={handleBackdropClick}
    >
      {/* Top close indicator with animation */}
      <div 
        className="absolute top-0 left-0 right-0 h-32 flex flex-col items-center justify-center cursor-pointer group"
        onClick={handleClose}
      >
        <ChevronDown 
          size={32} 
          className="text-card/80 animate-bounce group-hover:text-card transition-colors" 
        />
        <span className="text-card/60 text-sm mt-1 group-hover:text-card/80 transition-colors">
          اسحب للأسفل للإغلاق
        </span>
      </div>

      <div
        ref={sheetRef}
        className={`absolute bottom-0 left-0 right-0 bg-card shadow-cloud-lg max-h-[85vh] overflow-hidden ${
          isClosing ? 'animate-slide-down' : 'animate-slide-up'
        }`}
        style={{
          transform: `translateY(${dragY}px)`,
          transition: isDragging ? 'none' : 'transform 0.3s ease-out',
          borderRadius: '60% 60% 0 0 / 30px 30px 0 0',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Drag handle - cloud shaped */}
        <div className="sticky top-0 bg-card z-10 pt-4 pb-2 cursor-grab active:cursor-grabbing">
          <div 
            className="w-16 h-2 bg-border mx-auto"
            style={{
              borderRadius: '50% 50% 50% 50% / 100% 100% 0 0',
            }}
          />
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(85vh-40px)] pb-8">
          {/* Product image */}
          <div className="relative">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-64 sm:h-80 object-cover"
            />
            
            {/* Cloud transition overlay at bottom of image */}
            <div 
              className="absolute -bottom-1 left-0 right-0 h-16 bg-card"
              style={{
                borderRadius: '100% 100% 0 0 / 100% 100% 0 0',
              }}
            />
          </div>

          {/* Product details */}
          <div className="px-6 -mt-4 relative z-10">
            <div className="mb-3">
              <span className="text-sm text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                {product.category}
              </span>
            </div>

            <h2 className="text-2xl font-bold text-foreground mb-3">
              {product.name}
            </h2>

            <p className="text-muted-foreground leading-relaxed mb-6">
              {product.description}
            </p>

            {/* Stock info */}
            <div className="flex items-center gap-2 mb-6">
              <div className={`w-2 h-2 rounded-full ${product.stock > 10 ? 'bg-success' : product.stock > 0 ? 'bg-warning' : 'bg-destructive'}`} />
              <span className="text-sm text-muted-foreground">
                {product.stock > 10 ? 'متوفر في المخزون' : product.stock > 0 ? `متبقي ${product.stock} فقط` : 'نفد المخزون'}
              </span>
            </div>

            {/* Price and add to cart */}
            <div 
              className="flex items-center justify-between bg-secondary/50 p-4"
              style={{
                borderRadius: '40% 60% 40% 60% / 30px 30px 30px 30px',
              }}
            >
              <div>
                <span className="text-sm text-muted-foreground">السعر</span>
                <p className="text-3xl font-bold text-primary">
                  {product.price.toLocaleString()} <span className="text-lg">د.ع</span>
                </p>
              </div>

              {quantity === 0 ? (
                <Button
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={product.stock === 0}
                  className="gap-2 px-8"
                  style={{
                    borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
                  }}
                >
                  <ShoppingCart size={20} />
                  أضف للسلة
                </Button>
              ) : (
                <div 
                  className="flex items-center gap-3 bg-card p-2"
                  style={{
                    borderRadius: '30px',
                  }}
                >
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => handleUpdateQuantity(quantity - 1)}
                    className="h-10 w-10 rounded-full"
                  >
                    <Minus size={18} />
                  </Button>
                  <span className="text-xl font-bold w-8 text-center">{quantity}</span>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => handleUpdateQuantity(quantity + 1)}
                    disabled={quantity >= product.stock}
                    className="h-10 w-10 rounded-full"
                  >
                    <Plus size={18} />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductSheet;
