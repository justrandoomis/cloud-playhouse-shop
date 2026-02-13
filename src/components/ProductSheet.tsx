import { useState, useEffect, useRef } from 'react';
import { Product, ProductVariant } from '@/types';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Minus, Plus, ChevronDown, Check, ChevronLeft, ChevronRight, Heart, Loader2, ChevronUp, Share2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/LanguageContext';
import { useProductTranslation } from '@/hooks/useProductTranslation';
import { useVariantTranslation } from '@/hooks/useVariantTranslation';
import ProductDetailImage from './ProductDetailImage';

interface ProductSheetProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

const ProductSheet = ({ product, isOpen, onClose }: ProductSheetProps) => {
  const { addToCart, cart, updateCartQuantity } = useStore();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [isClosing, setIsClosing] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const startYRef = useRef<number>(0);
  const scrollTopRef = useRef<number>(0);

  // Use auto-translation hooks
  const dummyProduct: Product = { id: '', name: '', description: '', price: 0, cost: 0, stock: 0, category: '', image: '', createdAt: new Date() };
  const { translatedName: productName, translatedDescription: productDescription, isTranslating } = useProductTranslation(
    product || dummyProduct, 
    language
  );
  const { getTranslatedVariantName } = useVariantTranslation(language);

  // Handle visibility for animation
  useEffect(() => {
    if (isOpen) {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      setIsClosing(false);
      setDragY(0);
      setIsDragging(false);
      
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

  // Get all images for the product (deduplicated, video first if exists)
  const getProductImages = (): string[] => {
    if (!product) return [];
    const seen = new Set<string>();
    const videos: string[] = [];
    const images: string[] = [];
    
    // Add images from the images array first
    if (product.images && Array.isArray(product.images)) {
      for (const url of product.images as string[]) {
        if (!seen.has(url)) {
          seen.add(url);
          if (isVideoUrl(url)) {
            videos.push(url);
          } else {
            images.push(url);
          }
        }
      }
    }
    
    // Add main image if not already included
    if (product.image && !seen.has(product.image)) {
      seen.add(product.image);
      images.unshift(product.image);
    }
    
    // Video(0), Main image(1), Other images(2,3,4...)
    const result = [...videos, ...images];
    // If main image is at index 0 and there are videos, ensure main image comes after videos
    if (videos.length > 0 && product.image && !isVideoUrl(product.image)) {
      // Already handled: videos first, then images (main image first among images)
    }
    
    return result.length > 0 ? result : ['/placeholder.svg'];
  };

  const isVideoUrl = (url: string): boolean => {
    if (!url) return false;
    const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov'];
    const lowerUrl = url.toLowerCase();
    return videoExtensions.some(ext => lowerUrl.includes(ext));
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
      setTimeout(() => {
        setIsClosing(false);
        setDragY(0);
        setIsDragging(false);
        closeTimeoutRef.current = null;
      }, 50);
    }, 300);
  };

  // Handle browser back button
  useEffect(() => {
    if (isOpen) {
      window.history.pushState({ productSheet: true }, '');
      
      const handlePopState = (e: PopStateEvent) => {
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

  // Handle drag from ANYWHERE on the sheet
  const handleTouchStart = (e: React.TouchEvent) => {
    startYRef.current = e.touches[0].clientY;
    scrollTopRef.current = contentRef.current?.scrollTop || 0;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const currentY = e.touches[0].clientY;
    const deltaY = currentY - startYRef.current;
    const scrollTop = contentRef.current?.scrollTop || 0;
    
    // Only start dragging if scrolled to top and dragging down
    if (scrollTop <= 0 && deltaY > 0) {
      if (!isDragging) {
        setIsDragging(true);
      }
      e.preventDefault();
      const resistance = 0.5;
      setDragY(deltaY * resistance);
    }
  };

  const handleTouchEnd = () => {
    if (isDragging) {
      if (dragY > 80) {
        handleClose();
      } else {
        setDragY(0);
      }
      setIsDragging(false);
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
    
    if (product.variants && product.variants.length > 1 && !selectedVariant) {
      toast({
        title: t('selectColor'),
        description: t('selectColor'),
        variant: 'destructive',
      });
      return;
    }
    
    setIsAddingToCart(true);
    
    for (let i = 0; i < quantity; i++) {
      addToCart(product, selectedVariant || undefined);
    }
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    toast({
      title: t('addedToCart'),
      description: `${productName} × ${quantity}`,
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
          {t('dragToClose')}
        </span>
      </div>

      <div
        ref={sheetRef}
        className="absolute bottom-0 left-0 right-0 bg-card shadow-cloud-lg max-h-[85vh] flex flex-col"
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
        {/* Drag handle indicator */}
        <div className="flex-shrink-0 bg-card z-10 pt-4 pb-2">
          <div 
            className="w-16 h-2 bg-border mx-auto cursor-grab active:cursor-grabbing"
            style={{
              borderRadius: '50% 50% 50% 50% / 100% 100% 0 0',
            }}
          />
          <p className="text-center text-xs text-muted-foreground mt-2">{t('dragToClose')}</p>
        </div>

        {/* Content - scrollable */}
        <div 
          ref={contentRef} 
          className="flex-1 overflow-y-auto overscroll-y-contain pb-8 px-4"
          style={{
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {/* Product image carousel */}
          <div className="relative w-full max-w-md mx-auto">
            <div 
              className="aspect-square w-full overflow-hidden relative rounded-2xl border border-border/50"
            >
              <ProductDetailImage
                src={selectedVariant?.image || productImages[currentImageIndex]}
                alt={productName}
                isMain={true}
                className="w-full h-full"
              />
              
              {productImages.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); prevImage(); }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-card/90 hover:bg-card p-2 rounded-full shadow-lg border border-border/30 transition-all z-20"
                  >
                    <ChevronLeft size={20} className="text-foreground" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); nextImage(); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-card/90 hover:bg-card p-2 rounded-full shadow-lg border border-border/30 transition-all z-20"
                  >
                    <ChevronRight size={20} className="text-foreground" />
                  </button>
                </>
              )}
            </div>
            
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
                    <ProductDetailImage
                      src={img}
                      alt={`${productName} - ${index + 1}`}
                      isMain={false}
                      className="w-full h-full"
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

            <h2 className="text-2xl font-bold text-foreground mb-3 flex items-center gap-2">
              {isTranslating && <Loader2 className="w-5 h-5 animate-spin text-primary" />}
              {productName}
            </h2>

            {/* Description with show more */}
            <div className="mb-6">
              <p className={`text-muted-foreground leading-relaxed ${!showFullDescription && productDescription.length > 150 ? 'line-clamp-3' : ''}`}>
                {productDescription}
              </p>
              {productDescription.length > 150 && (
                <button
                  onClick={() => setShowFullDescription(!showFullDescription)}
                  className="text-primary text-sm mt-2 flex items-center gap-1 hover:underline"
                >
                  {showFullDescription ? (
                    <>
                      <ChevronUp size={14} />
                      {t('showLess')}
                    </>
                  ) : (
                    <>
                      <ChevronDown size={14} />
                      {t('showMore')}
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Embedded Video from Facebook/Instagram */}
            {(product as any).videoUrl && (() => {
              const url = (product as any).videoUrl;
              const isFacebook = url.includes('facebook.com') || url.includes('fb.watch');
              const isShareUrl = isFacebook && (url.includes('/share/') || url.includes('/reel/'));
              
              // Facebook share/reel URLs can't be embedded - show as link
              if (isFacebook && isShareUrl) {
                return (
                  <div className="mb-6">
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-4 rounded-2xl border border-border/50 bg-secondary/30 hover:bg-secondary/50 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-xl bg-[#1877F2] flex items-center justify-center flex-shrink-0">
                        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-white"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground text-sm">🎬 {t('video') || 'فيديو المنتج'}</p>
                        <p className="text-xs text-muted-foreground">اضغط لمشاهدة الفيديو على فيسبوك</p>
                      </div>
                      <ChevronLeft size={18} className="text-muted-foreground flex-shrink-0" />
                    </a>
                  </div>
                );
              }

              // For embeddable URLs (YouTube, Instagram, full FB video URLs)
              let embedSrc = url;
              if (isFacebook) {
                embedSrc = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=auto`;
              } else if (url.includes('instagram.com')) {
                const match = url.match(/\/(reel|p)\/([^/?]+)/);
                if (match) embedSrc = `https://www.instagram.com/${match[1]}/${match[2]}/embed/`;
              } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
                const match = url.match(/(?:v=|youtu\.be\/)([^&?]+)/);
                if (match) embedSrc = `https://www.youtube.com/embed/${match[1]}`;
              } else if (url.includes('tiktok.com')) {
                const match = url.match(/video\/(\d+)/);
                if (match) embedSrc = `https://www.tiktok.com/embed/v2/${match[1]}`;
              }

              return (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <span>🎬</span> {t('video') || 'فيديو المنتج'}
                  </h3>
                  <div className="relative w-full rounded-2xl overflow-hidden border border-border/50" style={{ aspectRatio: '9/16', maxHeight: '400px' }}>
                    <iframe
                      src={embedSrc}
                      className="absolute inset-0 w-full h-full border-0"
                      allow="autoplay; encrypted-media; fullscreen"
                      allowFullScreen
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                </div>
              );
            })()}

            {/* Variants Selection */}
            {product.variants && product.variants.length > 0 && (
              <div className="mb-6">
                {/* Colors - variants with color property */}
                {product.variants.some(v => v.color) && (
                  <div className="mb-4">
                    <h3 className="text-sm font-medium text-foreground mb-3">{t('selectColor')}:</h3>
                    <div className="flex flex-wrap gap-3">
                      {product.variants.filter(v => v.color).map((variant) => (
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
                          <div 
                            className="w-5 h-5 border border-border shadow-sm"
                            style={{ 
                              backgroundColor: variant.color,
                              borderRadius: '50%',
                            }}
                          />
                          <span className={`text-sm ${variant.stock === 0 ? 'line-through text-muted-foreground' : ''}`}>
                            {getTranslatedVariantName(variant)}
                          </span>
                          {selectedVariant?.id === variant.id && (
                            <Check size={14} className="text-primary" />
                          )}
                          {variant.stock === 0 && (
                            <span className="text-xs text-destructive">({t('soldOut')})</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Options - variants without color property */}
                {product.variants.some(v => !v.color) && (
                  <div className="mb-4">
                    <h3 className="text-sm font-medium text-foreground mb-3">{t('selectOption')}:</h3>
                    <div className="flex flex-wrap gap-3">
                      {product.variants.filter(v => !v.color).map((variant) => (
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
                          {variant.image && (
                            <img 
                              src={variant.image} 
                              alt={variant.name}
                              className="w-6 h-6 rounded object-cover"
                            />
                          )}
                          <span className={`text-sm ${variant.stock === 0 ? 'line-through text-muted-foreground' : ''}`}>
                            {getTranslatedVariantName(variant)}
                          </span>
                          {selectedVariant?.id === variant.id && (
                            <Check size={14} className="text-primary" />
                          )}
                          {variant.stock === 0 && (
                            <span className="text-xs text-destructive">({t('soldOut')})</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedVariant && (
                  <p className="text-xs text-muted-foreground mt-2">
                    {t('available')}: {selectedVariant.stock} {t('pieces')} | {t('price')}: {selectedVariant.price.toLocaleString()} {t('currency')}
                  </p>
                )}
              </div>
            )}

            {/* Stock info */}
            <div className="flex items-center gap-2 mb-6">
              <div className={`w-2 h-2 rounded-full ${currentStock > 10 ? 'bg-success' : currentStock > 0 ? 'bg-warning' : 'bg-destructive'}`} />
              <span className="text-sm text-muted-foreground">
                {currentStock > 10 ? t('available') : currentStock > 0 ? `${t('onlyLeft')} ${currentStock}` : t('outOfStock')}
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
                  <span className="text-sm text-muted-foreground">{t('price')}</span>
                  <p className="text-3xl font-bold text-primary">
                    {currentPrice.toLocaleString()} <span className="text-lg">{t('currency')}</span>
                  </p>
                </div>
                
                {/* Favorite & Share buttons */}
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleToggleFavorite}
                    className={`h-9 w-9 rounded-full ${isFavorite(product.id) ? 'bg-destructive/10 border-destructive' : ''}`}
                  >
                    <Heart 
                      size={18} 
                      className={isFavorite(product.id) ? 'text-destructive fill-destructive' : 'text-muted-foreground'} 
                    />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 rounded-full"
                    onClick={() => {
                      const shareUrl = `${window.location.origin}/?product=${product.id}`;
                      const text = `${productName}\n💰 ${currentPrice.toLocaleString()} ${t('currency')}\n\n${shareUrl}`;
                      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                    }}
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 text-success fill-success"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 rounded-full"
                    onClick={() => {
                      const shareUrl = `${window.location.origin}/?product=${product.id}`;
                      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank', 'width=600,height=400');
                    }}
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#1877F2] fill-[#1877F2]"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 rounded-full"
                    onClick={async () => {
                      const shareUrl = `${window.location.origin}/?product=${product.id}`;
                      const text = `${productName} - ${currentPrice.toLocaleString()} ${t('currency')}`;
                      if (navigator.share) {
                        try {
                          await navigator.share({ title: productName, text, url: shareUrl });
                        } catch {}
                      } else {
                        await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
                        toast({ title: t('copied') || 'تم النسخ' });
                      }
                    }}
                  >
                    <Share2 size={16} className="text-muted-foreground" />
                  </Button>
                </div>
              </div>

              {/* Quantity selector */}
              {cartQuantity === 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t('quantity')}:</span>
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
                      {t('adding')}
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={20} />
                      {t('addToCart')}
                    </>
                  )}
                </Button>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-success">{t('inCart')} ({cartQuantity})</span>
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