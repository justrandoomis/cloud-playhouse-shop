import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { imageFallback } from '@/lib/imageOptimization';
import './product-sheet.css';
import * as Dialog from '@radix-ui/react-dialog';
import { categoryLabel } from '@/lib/categoryLabel';
import { defaultVariant } from '@/lib/catalog';
import { Product, ProductVariant } from '@/types';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Minus, Plus, ChevronDown, Check, ChevronLeft, ChevronRight, Heart, Loader2, Expand, Play, X, Share2 } from 'lucide-react';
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
  const swipe = useRef<{ x: number; y: number } | null>(null);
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
    return videoExtensions.some(ext => lowerUrl.includes(ext)) || (lowerUrl.includes('/videos/') && !lowerUrl.includes('facebook.com'));
  };

  const getEmbedUrl = (url: string): string => {
    if (url.includes('facebook.com') || url.includes('fb.watch')) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=560`;
    } else if (url.includes('instagram.com')) {
      const match = url.match(/\/(reel|p)\/([^/?]+)/);
      if (match) return `https://www.instagram.com/${match[1]}/${match[2]}/embed/`;
    } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const match = url.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/)([\w-]{11})/);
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

  const activeSrc = productImages[currentImageIndex] ?? productImages[0];
  const hasGallery = productImages.length > 1;
  const rtl = language !== 'en';
  const shownQuantity = cartQuantity || quantity;
  const unitPrice = discountedPrice ?? currentPrice;
  const canPreorder = currentStock === 0 && product.preorderEnabled;
  const expandLabel = { ar: 'تكبير الصورة', ku: 'گەورەکردنی وێنە', en: 'Enlarge photo' }[language];

  const changeQuantity = (difference: number) => {
    const next = shownQuantity + difference;
    if (cartQuantity) handleUpdateQuantity(next);
    else setQuantity(Math.max(1, Math.min(available, next)));
  };

  const galleryKeys = (event: React.KeyboardEvent) => {
    if (!hasGallery || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable], video')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      if ((event.key === 'ArrowLeft') === rtl) nextImage();
      else prevImage();
    }
  };

  const galleryNavigation = hasGallery && (
    <>
      <button type="button" aria-label={t('previous')} onClick={prevImage}
        className="absolute start-2 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-border bg-card/95 shadow-md hover:bg-card">
        <ChevronLeft size={20} className="rtl:rotate-180" />
      </button>
      <button type="button" aria-label={t('next')} onClick={nextImage}
        className="absolute end-2 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-border bg-card/95 shadow-md hover:bg-card">
        <ChevronRight size={20} className="rtl:rotate-180" />
      </button>
    </>
  );

  const shareProduct = async () => {
    const url = window.location.origin + '/?product=' + encodeURIComponent(product.id);
    const text = productName + ' · ' + unitPrice.toLocaleString() + ' ' + t('currency');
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
  };

  return (
    <>
    <LoginRequiredAlert open={showLoginAlert} onOpenChange={setShowLoginAlert} productId={product.id} />
    <Dialog.Root open={isOpen} onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          dir={rtl ? 'rtl' : 'ltr'}
          onKeyDown={galleryKeys}
          onOpenAutoFocus={() => { opener.current = document.activeElement as HTMLElement; }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
          className="product-sheet border bg-card text-foreground outline-none"
          style={{ transform: `translateY(${dragY}px)`, transition: isDragging ? undefined : 'transform 150ms ease-out' }}
        >
          <div className="product-bar relative flex min-w-0 items-center gap-2">
            <div className="product-handle absolute inset-x-12 top-0 flex h-8 touch-none select-none justify-center pt-2"
              onTouchStart={e => { startYRef.current = e.touches[0].clientY; setIsDragging(true); }}
              onTouchMove={e => { if (isDragging) setDragY(Math.max(0, e.touches[0].clientY - startYRef.current)); }}
              onTouchCancel={() => { setIsDragging(false); setDragY(0); }}
              onTouchEnd={() => {
                if (dragY > 80) onClose();
                setIsDragging(false);
                setDragY(0);
              }}>
              <div className="h-1 w-12 rounded-full bg-muted-foreground/40" />
              <span className="sr-only">{t('dragToClose')}</span>
            </div>
            <Dialog.Close aria-label={t('close')} className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-foreground hover:bg-muted">
              <X size={20} />
            </Dialog.Close>
            <span className="min-w-0 flex-1 truncate text-sm font-bold text-primary">{categoryLabel(product.category, language)}</span>
            <Button variant="ghost" size="icon" className="relative size-11 shrink-0 rounded-full" aria-label={t('share')} onClick={shareProduct}>
              <Share2 />
            </Button>
            <Button variant="ghost" size="icon" className="relative size-11 shrink-0 rounded-full"
              aria-label={t('favorites')} aria-pressed={isFavorite(product.id)} onClick={handleToggleFavorite}>
              <Heart className={isFavorite(product.id) ? 'fill-destructive text-destructive' : ''} />
            </Button>
          </div>
          <div className="product-body">
            <div className="product-gallery min-w-0">
              <div className="product-stage relative w-full overflow-hidden rounded-2xl bg-secondary"
                onTouchStart={event => {
                  const touch = event.touches[0];
                  swipe.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
                }}
                onTouchCancel={() => { swipe.current = null; }}
                onTouchEnd={event => {
                  const start = swipe.current;
                  swipe.current = null;
                  if (!hasGallery || !start || event.target instanceof HTMLVideoElement) return;
                  const dx = event.changedTouches[0].clientX - start.x;
                  const dy = event.changedTouches[0].clientY - start.y;
                  if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
                  if ((dx > 0) === rtl) nextImage();
                  else prevImage();
                }}>
                {isVideoUrl(activeSrc) ? (
                  isDirectVideo(activeSrc) ? (
                    <video key={activeSrc} src={activeSrc} controls playsInline autoPlay loop muted
                      poster={product.image} className="size-full object-contain" />
                  ) : (
                    <iframe title={productName} src={getEmbedUrl(activeSrc)}
                      className="size-full border-0" allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
                  )
                ) : (
                  <Dialog.Root>
                    <Dialog.Trigger asChild>
                      <button aria-label={expandLabel} className="group relative block size-full cursor-zoom-in focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary">
                        <ProductDetailImage src={activeSrc} alt={productName} isMain className="size-full" />
                        <span className="absolute end-3 top-3 grid size-10 place-items-center rounded-full bg-slate-950/65 text-white group-hover:bg-slate-950/90">
                          <Expand size={17} />
                        </span>
                      </button>
                    </Dialog.Trigger>
                    <Dialog.Portal>
                      <Dialog.Overlay className="fixed inset-0 z-[60] bg-slate-950/95" />
                      <Dialog.Content className="fixed inset-0 z-[60] grid place-items-center p-3 outline-none"
                        aria-describedby={undefined} onKeyDown={event => event.stopPropagation()}>
                        <Dialog.Title className="sr-only">{productName}</Dialog.Title>
                        <Dialog.Close aria-label={t('close')} className="absolute end-4 top-4 z-10 grid size-12 place-items-center rounded-full bg-card text-foreground">
                          <X />
                        </Dialog.Close>
                        <img src={activeSrc} alt={productName} className="max-h-[94dvh] max-w-full object-contain"
                          onError={event => imageFallback(event.currentTarget)} />
                      </Dialog.Content>
                    </Dialog.Portal>
                  </Dialog.Root>
                )}
                {galleryNavigation}
                {hasGallery && <span aria-live="polite" dir="ltr" className="pointer-events-none absolute left-3 top-3 rounded-full bg-slate-950/70 px-3 py-1 text-xs font-bold text-white">
                  {currentImageIndex + 1} / {productImages.length}
                </span>}
              </div>
              {hasGallery && (
                <div className="product-thumbs mt-2 flex shrink-0 gap-2 overflow-x-auto p-1.5">
                  {productImages.map((src, index) => (
                    <button key={src} aria-label={productName + ' ' + (index + 1)} aria-pressed={currentImageIndex === index}
                      onClick={() => setCurrentImageIndex(index)}
                      className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-transparent bg-secondary aria-pressed:border-primary">
                      {isVideoUrl(src) ? <Play size={20} /> : <ProductDetailImage src={src} alt="" className="size-full" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="product-info min-w-0 break-words">
              <Dialog.Title className="text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">
                {isTranslating && <Loader2 className="me-2 inline size-5 animate-spin text-primary" />}
                <bdi>{productName}</bdi>
              </Dialog.Title>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="sr-only">{t('price')}</span>
                <span className="text-2xl font-extrabold text-primary md:text-3xl">
                  {unitPrice.toLocaleString()} <span className="text-base">{t('currency')}</span>
                </span>
                {discountedPrice !== null && (
                  <>
                    <del className="text-sm text-muted-foreground">{currentPrice.toLocaleString()} {t('currency')}</del>
                    {promotion?.ribbonText && <span className="text-sm font-bold text-destructive">{promotion.ribbonText}</span>}
                  </>
                )}
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm font-medium text-muted-foreground" aria-live="polite">
                <span className={`size-2 rounded-full ${currentStock > 10 ? 'bg-success' : currentStock > 0 ? 'bg-warning' : 'bg-destructive'}`} />
                <span>{currentStock > 10 ? t('available') : currentStock > 0
                  ? language === 'en' ? `Only ${currentStock} left` : `${t('onlyLeft')} ${currentStock}`
                  : t('outOfStock')}</span>
              </div>
              {product.variants && product.variants.length > 0 && (
                <fieldset className="mt-5 min-w-0 border-t pt-3">
                  <legend className="pe-3 text-sm font-bold">
                    {t(product.variants.every(v => v.color) ? 'selectColor' : 'selectOption')}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map(variant => {
                      const selected = selectedVariant?.id === variant.id;
                      const unavailable = variant.stock <= 0;
                      return (
                        <button key={variant.id} aria-pressed={selected} onClick={() => selectVariant(variant)}
                          disabled={unavailable && !product.preorderEnabled}
                          className="product-option inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm font-bold transition-colors hover:border-primary disabled:opacity-60">
                          {variant.color ? (
                            <span className="size-5 shrink-0 rounded-full border border-input" style={{ backgroundColor: variant.color }} />
                          ) : variant.image ? (
                            <ProductDetailImage src={variant.image} alt="" className="size-8 shrink-0 rounded-lg" />
                          ) : null}
                          <span className="min-w-0 break-words">{getTranslatedVariantName(variant)}</span>
                          {unavailable && <span className="text-xs text-muted-foreground">{t(product.preorderEnabled ? 'preorder' : 'soldOut')}</span>}
                          {selected && <Check size={16} className="shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {productDescription && (
                <div className="mt-5">
                  <p dir="auto" className={`whitespace-pre-line text-sm leading-7 text-muted-foreground ${!showFullDescription && productDescription.length > 150 ? 'line-clamp-3' : ''}`}>
                    {productDescription}
                  </p>
                  {productDescription.length > 150 && (
                    <button aria-expanded={showFullDescription} onClick={() => setShowFullDescription(!showFullDescription)}
                      className="mt-1 flex min-h-10 items-center gap-1 text-sm font-bold text-primary hover:underline">
                      {t(showFullDescription ? 'showLess' : 'showMore')}
                      <ChevronDown size={15} className={showFullDescription ? 'rotate-180' : ''} />
                    </button>
                  )}
                </div>
              )}
              <ProductReviews productId={product.id} productName={productName} />
            </div>
          </div>
          <div className="product-order space-y-3 border-t bg-card">
            <div className="flex items-center justify-between gap-2">
              <div aria-live="polite">
                <span className="block text-xs font-medium text-muted-foreground">
                  {cartQuantity ? t('inCart') : t('total')}
                </span>
                <span className="text-xl font-extrabold tabular-nums">
                  {(unitPrice * shownQuantity).toLocaleString()} <span className="text-sm">{t('currency')}</span>
                </span>
              </div>
              {(available > 0 || cartQuantity > 0) && (
                <div role="group" aria-label={t('quantity')} dir="ltr" className="flex shrink-0 items-center gap-1 rounded-2xl border bg-background p-0.5">
                  <Button size="icon" variant="ghost" aria-label={t('decreaseQuantity')} onClick={() => changeQuantity(-1)}
                    className="size-11 rounded-xl" disabled={!cartQuantity && shownQuantity <= 1}>
                    <Minus />
                  </Button>
                  <output className="min-w-7 text-center text-lg font-bold tabular-nums">{shownQuantity}</output>
                  <Button size="icon" variant="ghost" aria-label={t('increaseQuantity')} onClick={() => changeQuantity(1)}
                    className="size-11 rounded-xl" disabled={shownQuantity >= available}>
                    <Plus />
                  </Button>
                </div>
              )}
            </div>
            {cartQuantity ? (
              <Button asChild size="lg" className="w-full text-base">
                <Link to="/cart"><ShoppingCart />{t('shoppingCart')}</Link>
              </Button>
            ) : canPreorder ? (
              <Button size="lg" onClick={() => {
                if (!user) { setShowLoginAlert(true); return; }
                setShowPreorder(true);
              }} className="w-full bg-warning text-base text-warning-foreground hover:bg-warning/90">
                {t('preorder')}
              </Button>
            ) : (
              <Button size="lg" onClick={handleAddToCart} disabled={quantity > available} className="w-full text-base">
                <ShoppingCart />
                {t(available > 0 ? 'addToCart' : 'outOfStock')}
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
    <PreorderSheet product={product} variant={selectedVariant} open={showPreorder} onOpenChange={setShowPreorder} />
    </>
  );
};

export default ProductSheet;
