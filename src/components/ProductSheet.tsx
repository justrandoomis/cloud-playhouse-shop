import { useState, useEffect, useRef } from 'react';
import { Product, ProductVariant } from '@/types';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Minus, Plus, ChevronDown, Check, ChevronLeft, ChevronRight, Heart, Loader2, ChevronUp } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useToast } from '@/hooks/use-toast';

interface ProductSheetProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

const ProductSheet = ({ product, isOpen, onClose }: ProductSheetProps) => {
  const { addToCart, cart, updateCartQuantity } = useStore();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { toast } = useToast();
  const [isClosing, setIsClosing] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [canDrag, setCanDrag] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);

  // Handle visibility for animation
  useEffect(() => {
    if (isOpen) {
      // Cancel any pending close timeout
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      setIsClosing(false);
      setDragY(0);
      setIsDragging(false);
      
      // Trigger animation after mount
      const timer = setTimeout(() => setIsVisible(true), 10);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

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
  const cartQuantity = cartItem?.quantity || 0;

  // Set default variant and reset state when product changes
  useEffect(() => {
    if (product?.variants && product.variants.length > 0) {
      setSelectedVariant(product.variants[0]);
    } else {
      setSelectedVariant(null);
    }
    setCurrentImageIndex(0);
    setQuantity(1);
    setShowFullDescription(false);
  }, [product]);

  // Get all images for the product including variant images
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

  // Update image index when variant with image is selected
  useEffect(() => {
    if (selectedVariant?.image) {
      setCurrentImageIndex(0);
    }
  }, [selectedVariant]);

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
    if (isClosing) return;
    
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    
    setIsClosing(true);
    setIsVisible(false);
    
    closeTimeoutRef.current = window.setTimeout(() => {
      onClose();
      // Reset after parent updates isOpen
      setTimeout(() => {
        setIsClosing(false);
        setDragY(0);
        setIsDragging(false);
        closeTimeoutRef.current = null;
      }, 50);
    }, 300);
  };

  // Handle browser back button - close sheet instead of navigating away
  useEffect(() => {
    if (isOpen) {
      // Push a dummy state to handle back button
      window.history.pushState({ productSheet: true }, '');
      
      const handlePopState = (e: PopStateEvent) => {
        // If sheet is open and user pressed back, close the sheet
        if (isOpen && !isClosing) {
          e.preventDefault();
          handleClose();
        }
      };
      
      window.addEventListener('popstate', handlePopState);
      
      return () => {
        window.removeEventListener('popstate', handlePopState);
      };
    }
  }, [isOpen, isClosing]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const startYRef = useRef<number>(0);
  const lastScrollTopRef = useRef<number>(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    const contentEl = contentRef.current;
    // Allow drag when content is at top OR from handle
    const target = e.target as HTMLElement;
    const isFromHandle = target.closest('.drag-handle');
    const isAtTop = contentEl ? contentEl.scrollTop <= 0 : true;
    
    if (isFromHandle || isAtTop) {
      startYRef.current = e.touches[0].clientY;
      lastScrollTopRef.current = contentEl?.scrollTop || 0;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const contentEl = contentRef.current;
    const currentY = e.touches[0].clientY;
    const deltaY = currentY - startYRef.current;
    
    // Only start dragging if:
    // 1. We're pulling down (deltaY > 0)
    // 2. Content is at top (scrollTop <= 0)
    // 3. We started the touch when content was at top OR from handle
    const isAtTop = contentEl ? contentEl.scrollTop <= 0 : true;
    
    if (deltaY > 0 && isAtTop && lastScrollTopRef.current <= 0) {
      if (!isDragging && deltaY > 10) {
        setIsDragging(true);
      }
      if (isDragging) {
        e.preventDefault();
        // Apply resistance for smooth feel
        const resistance = 0.6;
        setDragY(deltaY * resistance);
      }
    }
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragY > 100) {
      handleClose();
    } else {
      setDragY(0);
    }
    startYRef.current = 0;
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % productImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + productImages.length) % productImages.length);
  };

  const handleAddToCart = async () => {
    if (!product) return;
    
    // Check if variant selection is required
    if (product.variants && product.variants.length > 1 && !selectedVariant) {
      toast({
        title: 'اختر اللون أو الخيار',
        description: 'يرجى اختيار اللون أو الخيار قبل الإضافة للسلة',
        variant: 'destructive',
      });
      return;
    }
    
    setIsAddingToCart(true);
    
    // Add multiple times based on quantity
    for (let i = 0; i < quantity; i++) {
      addToCart(product, selectedVariant || undefined);
    }
    
    // Small delay for visual feedback
    await new Promise(resolve => setTimeout(resolve, 500));
    
    toast({
      title: 'تم الإضافة إلى السلة',
      description: `${product.name} × ${quantity}`,
    });
    
    setIsAddingToCart(false);
    setQuantity(1);
  };

  const handleUpdateQuantity = (newQuantity: number) => {
    if (product) {
      updateCartQuantity(product.id, newQuantity, selectedVariant?.id);
    }
  };
  
  const handleToggleFavorite = () => {
    if (product) {
      toggleFavorite(product.id);
    }
  };

  const currentPrice = selectedVariant?.price ?? product?.price ?? 0;
  const currentStock = selectedVariant?.stock ?? product?.stock ?? 0;

  if (!isOpen && !isClosing) return null;
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50"
      style={{
        backgroundColor: isVisible && !isClosing ? 'rgba(0,0,0,0.4)' : 'transparent',
        backdropFilter: isVisible && !isClosing ? 'blur(4px)' : 'none',
        transition: 'background-color 0.35s ease-out, backdrop-filter 0.35s ease-out',
        pointerEvents: isVisible || isClosing ? 'auto' : 'none',
      }}
      onClick={handleBackdropClick}
    >
      {/* Top close indicator */}
      <div 
        className="absolute top-0 left-0 right-0 h-32 flex flex-col items-center justify-center cursor-pointer group"
        style={{
          opacity: isVisible && !isClosing ? 1 : 0,
          transition: 'opacity 0.3s ease-out',
        }}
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
        className="absolute bottom-0 left-0 right-0 bg-card shadow-cloud-lg max-h-[85vh] overflow-hidden"
        style={{
          transform: isVisible && !isClosing 
            ? `translateY(${dragY}px)` 
            : 'translateY(100%)',
          transition: isDragging 
            ? 'none' 
            : 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
          borderRadius: '60% 60% 0 0 / 30px 30px 0 0',
          willChange: 'transform',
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

        {/* Content - with improved scrolling */}
        <div 
          ref={contentRef} 
          className="overflow-y-auto overscroll-contain pb-8 px-4"
          style={{
            maxHeight: 'calc(85vh - 40px)',
            WebkitOverflowScrolling: 'touch',
            scrollBehavior: 'smooth',
          }}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {/* Product image carousel - square aspect ratio with padding */}
          <div className="relative w-full max-w-md mx-auto">
            <div 
              className="aspect-square w-full overflow-hidden relative rounded-2xl border border-border/50 bg-secondary/20"
            >
              <img
                src={selectedVariant?.image || productImages[currentImageIndex]}
                alt={product.name}
                className="w-full h-full object-contain p-2 transition-opacity duration-300"
              />
              
              {/* Image navigation arrows */}
              {productImages.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); prevImage(); }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-card/90 hover:bg-card p-2 rounded-full shadow-lg border border-border/30 transition-all"
                  >
                    <ChevronLeft size={20} className="text-foreground" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); nextImage(); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-card/90 hover:bg-card p-2 rounded-full shadow-lg border border-border/30 transition-all"
                  >
                    <ChevronRight size={20} className="text-foreground" />
                  </button>
                </>
              )}
            </div>
            
            {/* Image thumbnails for multiple images */}
            {productImages.length > 1 && (
              <div className="flex justify-center gap-3 mt-4">
                {productImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                      index === currentImageIndex 
                        ? 'border-primary shadow-md scale-105' 
                        : 'border-border/50 opacity-70 hover:opacity-100 hover:border-primary/50'
                    }`}
                  >
                    <img 
                      src={img} 
                      alt={`${product.name} - ${index + 1}`}
                      className="w-full h-full object-contain bg-secondary/30 p-1"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product details */}
          <div className="px-6 mt-4 relative z-10">
            <div className="mb-3">
              <span className="text-sm text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                {product.category}
              </span>
            </div>

            <h2 className="text-2xl font-bold text-foreground mb-3">
              {product.name}
            </h2>

            {/* Description with show more */}
            <div className="mb-6">
              <p className={`text-muted-foreground leading-relaxed ${!showFullDescription && product.description.length > 150 ? 'line-clamp-3' : ''}`}>
                {product.description}
              </p>
              {product.description.length > 150 && (
                <button
                  onClick={() => setShowFullDescription(!showFullDescription)}
                  className="text-primary text-sm mt-2 flex items-center gap-1 hover:underline"
                >
                  {showFullDescription ? (
                    <>
                      <ChevronUp size={14} />
                      عرض أقل
                    </>
                  ) : (
                    <>
                      <ChevronDown size={14} />
                      عرض المزيد
                    </>
                  )}
                </button>
              )}
            </div>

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
              className="flex flex-col gap-4 bg-secondary/50 p-4"
              style={{
                borderRadius: '20px',
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm text-muted-foreground">السعر</span>
                  <p className="text-3xl font-bold text-primary">
                    {currentPrice.toLocaleString()} <span className="text-lg">د.ع</span>
                  </p>
                </div>
                
                {/* Favorite button */}
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleToggleFavorite}
                  className={`h-12 w-12 rounded-full ${isFavorite(product.id) ? 'bg-destructive/10 border-destructive' : ''}`}
                >
                  <Heart 
                    size={24} 
                    className={isFavorite(product.id) ? 'text-destructive fill-destructive' : 'text-muted-foreground'} 
                  />
                </Button>
              </div>

              {/* Quantity selector - separate from add button */}
              {cartQuantity === 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">الكمية:</span>
                  <div 
                    className="flex items-center gap-3 bg-card p-2"
                    style={{ borderRadius: '20px' }}
                  >
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="h-9 w-9 rounded-full"
                      disabled={quantity <= 1}
                    >
                      <Minus size={16} />
                    </Button>
                    <span className="text-lg font-bold w-8 text-center">{quantity}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => setQuantity(Math.min(currentStock, quantity + 1))}
                      disabled={quantity >= currentStock}
                      className="h-9 w-9 rounded-full"
                    >
                      <Plus size={16} />
                    </Button>
                  </div>
                </div>
              )}

              {/* Add to cart or update quantity */}
              {cartQuantity === 0 ? (
                <Button
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={currentStock === 0 || isAddingToCart}
                  className="w-full gap-2"
                  style={{ borderRadius: '20px' }}
                >
                  {isAddingToCart ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      جاري الإضافة...
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={20} />
                      أضف للسلة
                    </>
                  )}
                </Button>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-success">في السلة ({cartQuantity})</span>
                  <div 
                    className="flex items-center gap-3 bg-card p-2"
                    style={{ borderRadius: '20px' }}
                  >
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleUpdateQuantity(cartQuantity - 1)}
                      className="h-9 w-9 rounded-full"
                    >
                      <Minus size={16} />
                    </Button>
                    <span className="text-lg font-bold w-8 text-center">{cartQuantity}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleUpdateQuantity(cartQuantity + 1)}
                      disabled={cartQuantity >= currentStock}
                      className="h-9 w-9 rounded-full"
                    >
                      <Plus size={16} />
                    </Button>
                  </div>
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