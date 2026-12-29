import { useState, useEffect, useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { categoryLabel } from '@/lib/categoryLabel';
import { defaultVariant } from '@/lib/catalog';
import { Product, ProductVariant } from '@/types';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Minus, Plus, ChevronDown, Check, ChevronLeft, ChevronRight, Heart, Loader2, ChevronUp, Share2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/LanguageContext';
import { useProductTranslation } from '@/hooks/useProductTranslation';
import { useVariantTranslation } from '@/hooks/useVariantTranslation';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { useAuth } from '@/hooks/useAuth';
import ProductDetailImage from './ProductDetailImage';
import ProductReviews from './ProductReviews';
import LoginRequiredAlert from './LoginRequiredAlert';
import PreorderSheet from './PreorderSheet';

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
  const { user } = useAuth();
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const [showPreorder, setShowPreorder] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(() => product ? defaultVariant(product) ?? null : null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const startYRef = useRef(0);
  const opener = useRef<HTMLElement | null>(null);

  // Use auto-translation hooks
  const dummyProduct: Product = { id: '', name: '', description: '', price: 0, cost: 0, stock: 0, category: '', image: '', createdAt: new Date() };
  const { translatedName: productName, translatedDescription: productDescription, isTranslating } = useProductTranslation(
    product || dummyProduct, 
    language
  );
  const { getTranslatedVariantName } = useVariantTranslation(language);

  // Get cart item for current product/variant
  const cartItem = product ? cart.find(
    (item) => 
      !item.bundleInstanceId && item.product.id === product.id &&
      item.selectedVariant?.id === selectedVariant?.id
  ) : null;
  const cartQuantity = cartItem?.quantity || 0;
  const bundledQuantity = selectedVariant ? 0 : cart.reduce((total, item) =>
    item.bundleInstanceId && item.product.id === product?.id ? total + item.quantity : total, 0);

  // Set default variant and reset state when product changes
  useEffect(() => {
    if (product?.variants && product.variants.length > 0) {
      setSelectedVariant(defaultVariant(product) ?? null);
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
    
    // Add video URL first if exists
    const videoUrl = product.videoUrl;
    if (videoUrl && !seen.has(videoUrl)) {
      seen.add(videoUrl);
      videos.push(videoUrl);
    }
    
    // Add images from the images array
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
    
    const all = [...videos, ...images];
    const result = selectedVariant?.image
      ? [selectedVariant.image, ...all.filter(url => url !== selectedVariant.image)]
      : all;
    return result.length > 0 ? result : ['/logo.png'];
  };

  const isVideoUrl = (url: string): boolean => {
    if (!url) return false;
    const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov'];
    const lowerUrl = url.toLowerCase();
    if (videoExtensions.some(ext => lowerUrl.includes(ext))) return true;
    if (lowerUrl.includes('/videos/')) return true;
    // External video platforms
    if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) return true;
    if (lowerUrl.includes('tiktok.com')) return true;
    if (lowerUrl.includes('facebook.com') || lowerUrl.includes('fb.watch')) return true;
    if (lowerUrl.includes('instagram.com')) return true;
    return false;
  };

  const isDirectVideo = (url: string): boolean => {
    if (!url) return false;
    const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov'];
    const lowerUrl = url.toLowerCase();
    return videoExtensions.some(ext => lowerUrl.includes(ext)) || lowerUrl.includes('/videos/');
  };

  const getEmbedUrl = (url: string): string => {
    if (url.includes('facebook.com') || url.includes('fb.watch')) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=560`;
    } else if (url.includes('instagram.com')) {
      const match = url.match(/\/(reel|p)\/([^/?]+)/);
      if (match) return `https://www.instagram.com/${match[1]}/${match[2]}/embed/`;
    } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const match = url.match(/(?:v=|youtu\.be\/)([^&?]+)/);
      if (match) return `https://www.youtube.com/embed/${match[1]}?controls=1&modestbranding=1&rel=0`;
    } else if (url.includes('tiktok.com')) {
      const match = url.match(/video\/(\d+)/);
      if (match) return `https://www.tiktok.com/embed/v2/${match[1]}`;
    }
    return url;
  };

  const productImages = getProductImages();

  const selectVariant = (variant: ProductVariant) => {
    setSelectedVariant(variant);
    setQuantity(1);
    setCurrentImageIndex(0);
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % productImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + productImages.length) % productImages.length);
  };

  const handleAddToCart = () => {
    if (!product || quantity > available || quantity < 1) return;

    if (!user) {
      setShowLoginAlert(true);
      return;
    }
    
    if (product.variants && product.variants.length > 1 && !selectedVariant) {
      toast({
        title: t('selectColor'),
        description: t('selectColor'),
        variant: 'destructive',
      });
      return;
    }
    
    for (let i = 0; i < quantity; i++) {
      addToCart(product, selectedVariant || undefined);
    }
    
    toast({
      title: t('addedToCart'),
      description: `${productName} × ${quantity}`,
    });
    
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

  const { getProductPromotion } = useSharedPromotions();
  const currentPrice = selectedVariant?.price ?? product?.price ?? 0;
  const currentStock = selectedVariant?.stock ?? product?.stock ?? 0;
  const available = Math.max(0, currentStock - bundledQuantity);
  const promotion = product ? getProductPromotion(product.id, product.category) : null;
  const discountedPrice = promotion ? Math.round(currentPrice * (1 - promotion.discountPercentage / 100)) : null;

  if (!isOpen) return null;
  if (!product) return null;

  return (
    <>
    <LoginRequiredAlert 
      open={showLoginAlert} 
      onOpenChange={setShowLoginAlert} 
      productId={product.id} 
    />
    <Dialog.Root open={isOpen} onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={() => { opener.current = document.activeElement as HTMLElement; }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-3xl flex-col overflow-hidden rounded-t-3xl border bg-card shadow-2xl outline-none"
          style={{ transform: `translateY(${dragY}px)`, transition: isDragging ? undefined : 'transform 150ms ease-out' }}
        >
          <Dialog.Title className="sr-only">{productName}</Dialog.Title>
          <div className="relative shrink-0 touch-none select-none px-12 py-3"
            onTouchStart={e => { startYRef.current = e.touches[0].clientY; setIsDragging(true); }}
            onTouchMove={e => { if (isDragging) setDragY(Math.max(0, e.touches[0].clientY - startYRef.current)); }}
            onTouchCancel={() => { setIsDragging(false); setDragY(0); }}
            onTouchEnd={() => {
              if (dragY > 80) onClose();
              setIsDragging(false);
              setDragY(0);
            }}>
            <div className="mx-auto h-1.5 w-14 rounded-full bg-muted-foreground" />
            <p className="mt-1 text-center text-xs text-muted-foreground">{t('dragToClose')}</p>
            <Dialog.Close aria-label={t('close')} className="absolute end-3 top-2 grid size-10 place-items-center rounded-full bg-secondary">
              <ChevronDown />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-y-contain px-4 pb-12">
          {/* Product image carousel */}
          <div className="relative w-full max-w-md mx-auto">
            <div 
              className="aspect-square w-full overflow-hidden relative rounded-2xl border border-border/50"
            >
              {(() => {
                const currentSrc = productImages[currentImageIndex] ?? productImages[0];
                if (isVideoUrl(currentSrc)) {
                  if (isDirectVideo(currentSrc)) {
                    return (
                      <video
                        src={currentSrc}
                        controls
                        playsInline
                        autoPlay
                        loop
                        muted
                        className="w-full h-full object-contain p-2"
                      />
                    );
                  } else {
                    return (
                      <iframe
                        title={productName}
                        src={getEmbedUrl(currentSrc)}
                        className="w-full h-full border-0"
                        allow="autoplay; encrypted-media; fullscreen"
                        allowFullScreen
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    );
                  }
                }
                return (
                  <ProductDetailImage
                    src={currentSrc}
                    alt={productName}
                    isMain={true}
                    className="w-full h-full"
                  />
                );
              })()}
              
              {productImages.length > 1 && (
                <>
                  <button
                    aria-label={t('previous')} onClick={prevImage}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-card/90 hover:bg-card p-2 rounded-full shadow-lg border border-border/30 transition-all z-20"
                  >
                    <ChevronLeft size={20} className="text-foreground" />
                  </button>
                  <button
                    aria-label={t('next')} onClick={nextImage}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-card/90 hover:bg-card p-2 rounded-full shadow-lg border border-border/30 transition-all z-20"
                  >
                    <ChevronRight size={20} className="text-foreground" />
                  </button>
                </>
              )}
            </div>
            
            {productImages.length > 1 && (
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                {productImages.map((img, index) => (
                  <button
                    key={index}
                    aria-label={productName + " " + (index + 1)} aria-pressed={currentImageIndex === index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all relative ${
                      index === currentImageIndex 
                        ? 'border-primary shadow-md scale-105' 
                        : 'border-border/50 opacity-70 hover:opacity-100 hover:border-primary/50'
                    }`}
                  >
                    {isVideoUrl(img) ? (
                      <div className="w-full h-full bg-secondary/50 flex items-center justify-center">
                        <span className="text-lg">🎬</span>
                      </div>
                    ) : (
                      <ProductDetailImage
                        src={img}
                        alt={`${productName} - ${index + 1}`}
                        isMain={false}
                        className="w-full h-full"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product details */}
          <div className="mt-4 break-words sm:px-6">
            <div className="mb-3">
              <span className="text-sm text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                {categoryLabel(product.category, language)}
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
                          aria-pressed={selectedVariant?.id === variant.id}
                          onClick={() => selectVariant(variant)}
                          className={`relative flex items-center gap-2 px-4 py-2 border-2 transition-all ${
                            selectedVariant?.id === variant.id
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/50'
                          }`}
                          style={{ borderRadius: '20px' }}
                          disabled={variant.stock <= 0 && !product.preorderEnabled}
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
                          aria-pressed={selectedVariant?.id === variant.id}
                          onClick={() => selectVariant(variant)}
                          className={`relative flex items-center gap-2 px-4 py-2 border-2 transition-all ${
                            selectedVariant?.id === variant.id
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/50'
                          }`}
                          style={{ borderRadius: '20px' }}
                          disabled={variant.stock <= 0 && !product.preorderEnabled}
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
                  {discountedPrice !== null ? (
                    <div>
                      <p className="text-sm text-muted-foreground line-through">
                        {currentPrice.toLocaleString()} {t('currency')}
                      </p>
                      <p className="text-3xl font-bold text-destructive">
                        {discountedPrice.toLocaleString()} <span className="text-lg">{t('currency')}</span>
                      </p>
                      <span className="text-xs text-destructive/80">{promotion?.ribbonText}</span>
                    </div>
                  ) : (
                    <p className="text-3xl font-bold text-primary">
                      {currentPrice.toLocaleString()} <span className="text-lg">{t('currency')}</span>
                    </p>
                  )}
                </div>
                
                {/* Favorite & Share buttons */}
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t('favorites')} aria-pressed={isFavorite(product.id)}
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
                    aria-label={t('share')}
                    onClick={async () => {
                      const url = window.location.origin + '/?product=' + encodeURIComponent(product.id);
                      const text = productName + ' · ' + (discountedPrice ?? currentPrice).toLocaleString() + ' ' + t('currency');
                      try {
                        if (navigator.share) {
                          await navigator.share({ title: productName, text, url });
                        } else {
                          await navigator.clipboard.writeText(text + '\n' + url);
                          toast({ title: t('copied') });
                        }
                      } catch (error) {
                        if (error instanceof Error && error.name === 'AbortError') return;
                        toast({ title: t('shareFailed'), description: url, variant: 'destructive' });
                      }
                    }}
                  >
                    <Share2 size={16} className="text-muted-foreground" />
                  </Button>
                </div>
              </div>

              {/* Quantity selector */}
              {cartQuantity === 0 && available > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t('quantity')}:</span>
                  <div 
                    className="flex items-center gap-3 bg-card p-2"
                    style={{ borderRadius: '20px' }}
                  >
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={t('quantity') + ' −'} onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="h-9 w-9 rounded-full"
                      disabled={quantity <= 1}
                    >
                      <Minus size={16} />
                    </Button>
                    <span className="text-lg font-bold w-8 text-center">{quantity}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={t('quantity') + ' +'} onClick={() => setQuantity(Math.min(available, quantity + 1))}
                      disabled={quantity >= available}
                      className="h-9 w-9 rounded-full"
                    >
                      <Plus size={16} />
                    </Button>
                  </div>
                </div>
              )}

              {/* Add to cart or update quantity */}
              {cartQuantity === 0 ? (
                currentStock === 0 && product.preorderEnabled ? (
                  <Button
                    size="lg"
                    onClick={() => {
                      if (!user) { setShowLoginAlert(true); return; }
                      setShowPreorder(true);
                    }}
                    className="w-full gap-2 bg-warning text-warning-foreground hover:bg-warning/90"
                    style={{ borderRadius: '20px' }}
                  >
                    {t('preorder')}
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    onClick={handleAddToCart}
                    disabled={quantity > available}
                    className="w-full gap-2"
                    style={{ borderRadius: '20px' }}
                  >
                    <ShoppingCart size={20} />
                    {t(available > 0 ? 'addToCart' : 'outOfStock')}
                  </Button>
                )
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
                      aria-label={t('quantity') + ' −'} onClick={() => handleUpdateQuantity(cartQuantity - 1)}
                      className="h-9 w-9 rounded-full"
                    >
                      <Minus size={16} />
                    </Button>
                    <span className="text-lg font-bold w-8 text-center">{cartQuantity}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={t('quantity') + ' +'} onClick={() => handleUpdateQuantity(cartQuantity + 1)}
                      disabled={cartQuantity >= available}
                      className="h-9 w-9 rounded-full"
                    >
                      <Plus size={16} />
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Reviews Section */}
            <ProductReviews productId={product.id} productName={productName} />
          </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
    <PreorderSheet
      product={product}
      variant={selectedVariant}
      open={showPreorder}
      onOpenChange={setShowPreorder}
    />
    </>
  );
};

export default ProductSheet;