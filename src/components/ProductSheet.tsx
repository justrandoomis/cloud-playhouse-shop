import { useState, useEffect, useRef } from 'react';
import { Product, ProductVariant } from '@/types';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Minus, Plus, ChevronDown, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

interface ProductSheetProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

const ProductSheet = ({ product, isOpen, onClose }: ProductSheetProps) => {
  const { addToCart, cart, updateCartQuantity } = useStore();
  const [isClosing, setIsClosing] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [canDrag, setCanDrag] = useState(true);
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);

  // Handle visibility for animation - reset states when opening
  useEffect(() => {
    if (isOpen) {
      // Cancel any pending close timeout immediately
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      // Reset all states immediately when opening
      setIsClosing(false);
      setDragY(0);
      setIsDragging(false);
      
      // Use a minimal delay for the animation to trigger
      const animationFrame = requestAnimationFrame(() => {
        setIsVisible(true);
      });
      
      return () => cancelAnimationFrame(animationFrame);
    } else if (!isClosing) {
      // Only reset visibility if not in closing animation
      setIsVisible(false);
    }
  }, [isOpen, isClosing]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  // Get cart item for current product/variant
  const cartItem = product ? cart.find(
    (item) => 
      item.product.id === product.id && 
      item.selectedVariant?.id === selectedVariant?.id
  ) : null;
  const quantity = cartItem?.quantity || 0;

  // Set default variant and reset image index when product changes
  useEffect(() => {
    if (product?.variants && product.variants.length > 0) {
      setSelectedVariant(product.variants[0]);
    } else {
      setSelectedVariant(null);
    }
    setCurrentImageIndex(0);
  }, [product]);

  // Get all images for the product
  const getProductImages = (): string[] => {
    if (!product) return [];
    const images: string[] = [];
    if (product.image) images.push(product.image);
    if (product.images && Array.isArray(product.images)) {
      images.push(...(product.images as string[]));
    }
    return images.length > 0 ? images : ['/placeholder.svg'];
  };

  const productImages = getProductImages();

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
    if (isClosing) return; // Prevent double close
    
    // Clear any existing timeout first
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    
    setIsClosing(true);
    setIsVisible(false);
    
    closeTimeoutRef.current = window.setTimeout(() => {
      setIsClosing(false);
      setDragY(0);
      setIsDragging(false);
      onClose();
      closeTimeoutRef.current = null;
    }, 300);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    // Only allow drag from the handle area, not from content
    const target = e.target as HTMLElement;
    if (target.closest('.drag-handle')) {
      setIsDragging(true);
      setDragY(0);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const touch = e.touches[0];
    const sheetElement = sheetRef.current;
    if (!sheetElement) return;
    
    const rect = sheetElement.getBoundingClientRect();
    const diff = touch.clientY - rect.top - 20; // 20px is drag handle offset
    if (diff > 0) {
      setDragY(diff);
    }
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragY > 150) {
      handleClose();
    } else {
      setDragY(0);
    }
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % productImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + productImages.length) % productImages.length);
  };

  const handleAddToCart = () => {
    if (product) {
      addToCart(product, selectedVariant || undefined);
    }
  };

  const handleUpdateQuantity = (newQuantity: number) => {
    if (product) {
      updateCartQuantity(product.id, newQuantity, selectedVariant?.id);
    }
  };

  const currentPrice = selectedVariant?.price ?? product?.price ?? 0;
  const currentStock = selectedVariant?.stock ?? product?.stock ?? 0;

  if (!isOpen && !isClosing) return null;
  if (!product) return null;

  const shouldShow = isVisible && !isClosing;

  return (
    <div
      className={`fixed inset-0 z-50 transition-all duration-300 ease-out ${
        shouldShow
          ? 'bg-foreground/40 backdrop-blur-sm'
          : 'bg-transparent backdrop-blur-none'
      }`}
      style={{ opacity: shouldShow ? 1 : 0 }}
      onClick={handleBackdropClick}
    >
      {/* Top close indicator with animation */}
      <div 
        className={`absolute top-0 left-0 right-0 h-32 flex flex-col items-center justify-center cursor-pointer group transition-opacity duration-300`}
        style={{ opacity: shouldShow ? 1 : 0 }}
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
        className="absolute bottom-0 left-0 right-0 bg-card shadow-cloud-lg max-h-[85vh] overflow-hidden will-change-transform"
        style={{
          transform: shouldShow 
            ? `translateY(${dragY}px)` 
            : 'translateY(100%)',
          transition: isDragging ? 'none' : 'transform 0.4s cubic-bezier(0.32, 0.72, 0, 1)',
          borderRadius: '60% 60% 0 0 / 30px 30px 0 0',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Drag handle - cloud shaped */}
        <div className="drag-handle sticky top-0 bg-card z-10 pt-4 pb-2 cursor-grab active:cursor-grabbing">
          <div 
            className="w-16 h-2 bg-border mx-auto"
            style={{
              borderRadius: '50% 50% 50% 50% / 100% 100% 0 0',
            }}
          />
        </div>

        {/* Content */}
        <div ref={contentRef} className="overflow-y-auto max-h-[calc(85vh-40px)] pb-8">
          {/* Product image carousel - square aspect ratio */}
          <div className="relative w-full max-w-md mx-auto">
            <div className="aspect-square w-full overflow-hidden relative">
              <img
                src={productImages[currentImageIndex]}
                alt={product.name}
                className="w-full h-full object-contain bg-secondary/30 transition-opacity duration-300"
              />
              
              {/* Image navigation arrows */}
              {productImages.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); prevImage(); }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-card/80 hover:bg-card p-2 rounded-full shadow-md transition-all"
                  >
                    <ChevronLeft size={20} className="text-foreground" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); nextImage(); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-card/80 hover:bg-card p-2 rounded-full shadow-md transition-all"
                  >
                    <ChevronRight size={20} className="text-foreground" />
                  </button>
                </>
              )}
            </div>
            
            {/* Image indicators */}
            {productImages.length > 1 && (
              <div className="flex justify-center gap-2 mt-3">
                {productImages.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === currentImageIndex 
                        ? 'bg-primary w-4' 
                        : 'bg-muted-foreground/40 hover:bg-muted-foreground/60'
                    }`}
                  />
                ))}
              </div>
            )}
            
            {/* Cloud transition overlay at bottom of image */}
            <div 
              className="absolute -bottom-1 left-0 right-0 h-12 bg-card pointer-events-none"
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

            {/* Variants Selection */}
            {product.variants && product.variants.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-foreground mb-3">اختر اللون:</h3>
                <div className="flex flex-wrap gap-3">
                  {product.variants.map((variant) => (
                    <button
                      key={variant.id}
                      onClick={() => setSelectedVariant(variant)}
                      className={`relative flex items-center gap-2 px-4 py-2 border-2 transition-all ${
                        selectedVariant?.id === variant.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                      style={{ borderRadius: '20px' }}
                      disabled={variant.stock === 0}
                    >
                      {variant.color && (
                        <div 
                          className="w-5 h-5 border border-border shadow-sm"
                          style={{ 
                            backgroundColor: variant.color,
                            borderRadius: '50%',
                          }}
                        />
                      )}
                      <span className={`text-sm ${variant.stock === 0 ? 'line-through text-muted-foreground' : ''}`}>
                        {variant.name}
                      </span>
                      {selectedVariant?.id === variant.id && (
                        <Check size={14} className="text-primary" />
                      )}
                      {variant.stock === 0 && (
                        <span className="text-xs text-destructive">(نفد)</span>
                      )}
                    </button>
                  ))}
                </div>
                {selectedVariant && (
                  <p className="text-xs text-muted-foreground mt-2">
                    المتوفر: {selectedVariant.stock} قطعة | السعر: {selectedVariant.price.toLocaleString()} د.ع
                  </p>
                )}
              </div>
            )}

            {/* Stock info */}
            <div className="flex items-center gap-2 mb-6">
              <div className={`w-2 h-2 rounded-full ${currentStock > 10 ? 'bg-success' : currentStock > 0 ? 'bg-warning' : 'bg-destructive'}`} />
              <span className="text-sm text-muted-foreground">
                {currentStock > 10 ? 'متوفر في المخزون' : currentStock > 0 ? `متبقي ${currentStock} فقط` : 'نفد المخزون'}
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
                  {currentPrice.toLocaleString()} <span className="text-lg">د.ع</span>
                </p>
              </div>

              {quantity === 0 ? (
                <Button
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={currentStock === 0}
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
                    disabled={quantity >= currentStock}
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