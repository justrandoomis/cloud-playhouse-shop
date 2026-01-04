import { useState, useEffect, useRef } from 'react';
import { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { ShoppingCart, X, Minus, Plus, Cloud } from 'lucide-react';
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
      {/* Top click area indicator */}
      <div className="absolute top-0 left-0 right-0 h-24 flex items-center justify-center">
        <div className="w-12 h-1.5 bg-card/50 rounded-full" />
      </div>

      <div
        ref={sheetRef}
        className={`absolute bottom-0 left-0 right-0 bg-card rounded-t-3xl shadow-cloud-lg max-h-[85vh] overflow-hidden ${
          isClosing ? 'animate-slide-down' : 'animate-slide-up'
        }`}
        style={{
          transform: `translateY(${dragY}px)`,
          transition: isDragging ? 'none' : 'transform 0.3s ease-out',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Drag handle */}
        <div className="sticky top-0 bg-card z-10 pt-3 pb-2 cursor-grab active:cursor-grabbing">
          <div className="w-12 h-1.5 bg-border rounded-full mx-auto" />
        </div>

        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 left-4 p-2 rounded-full bg-secondary hover:bg-secondary/80 transition-colors z-20"
        >
          <X size={20} className="text-foreground" />
        </button>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(85vh-40px)] pb-8">
          {/* Product image */}
          <div className="relative">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-64 sm:h-80 object-cover"
            />
            
            {/* Cloud decoration */}
            <div className="absolute -bottom-8 left-0 right-0 flex justify-center">
              <Cloud 
                size={150} 
                className="text-card fill-card" 
                strokeWidth={0}
              />
            </div>
          </div>

          {/* Product details */}
          <div className="px-6 pt-0 relative z-10">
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
            <div className="flex items-center justify-between bg-secondary/50 rounded-2xl p-4">
              <div>
                <span className="text-sm text-muted-foreground">السعر</span>
                <p className="text-3xl font-bold text-primary">
                  {product.price} <span className="text-lg">ر.س</span>
                </p>
              </div>

              {quantity === 0 ? (
                <Button
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={product.stock === 0}
                  className="gap-2 px-8"
                >
                  <ShoppingCart size={20} />
                  أضف للسلة
                </Button>
              ) : (
                <div className="flex items-center gap-3 bg-card rounded-xl p-2">
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => handleUpdateQuantity(quantity - 1)}
                    className="h-10 w-10"
                  >
                    <Minus size={18} />
                  </Button>
                  <span className="text-xl font-bold w-8 text-center">{quantity}</span>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => handleUpdateQuantity(quantity + 1)}
                    disabled={quantity >= product.stock}
                    className="h-10 w-10"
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
