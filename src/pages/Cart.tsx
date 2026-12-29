import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Trash2, Minus, Plus, ReceiptText, ArrowRight, MapPin, StickyNote, ChevronDown, Loader2, CheckCircle, Tag, X, Star, Gift, Camera, Video, ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import AddressManager from '@/components/AddressManager';

import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/hooks/useAuth';
import { useBundles } from '@/hooks/useBundles';
import { itemKey as getItemKey, orderItemNotes } from '@/lib/cart';
import { imageFallback } from '@/lib/imageOptimization';
import { priceCart, orderTotals } from '../../supabase/functions/_shared/checkout';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { useValidateCoupon, CouponValidation } from '@/hooks/useValidateCoupon';
import { useDiscountTiers } from '@/hooks/useDiscountTiers';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { DeliveryAddress, CartItem } from '@/types';
import CartProgressBar from '@/components/CartProgressBar';

const Cart = () => {
  const { cart } = useStore();
  const { t } = useLanguage();
  const [successOrderId, setSuccessOrderId] = useState('');
  if (cart.length || successOrderId) {
    return <Checkout successOrderId={successOrderId} onSuccess={setSuccessOrderId} />;
  }
  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />
      <main className="relative z-10 mx-auto max-w-lg px-5 pt-[12vh] pb-32 text-center">
        <div className="mx-auto mb-7 grid size-24 place-items-center rounded-[2rem] bg-primary/10 text-primary -rotate-6">
          <ShoppingCart size={42} className="text-primary" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold mb-7">{t('cartEmpty')}</h1>
        <div className="flex flex-col items-center gap-4">
          <Button asChild size="lg" className="min-w-56 h-12 rounded-2xl text-base font-extrabold">
            <Link to="/">{t('browseProducts')}<ArrowRight size={18} className="rtl:rotate-180" /></Link>
          </Button>
          <Link className="text-primary font-bold py-2 hover:underline" to="/favorites">{t('favorites')}</Link>
        </div>
      </main>
    </div>
  );
};

const Checkout = ({ successOrderId, onSuccess }: { successOrderId: string; onSuccess: (id: string) => void }) => {
  const submitting = useRef(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const productLabel = ({ product }: CartItem) => {
    if (language === 'en') return product.nameEn || product.name;
    if (language === 'ku') return product.nameKu || product.name;
    return product.name;
  };
  const {
    deliveryPrices, deliveryTiers, loading: deliveryLoading, error: deliveryError,
    getDeliveryPrice, refetch: refreshDelivery,
  } = useDeliveryPrices();
  const { validateCoupon, applyCoupon, loading: couponLoading } = useValidateCoupon();
  const { calculateAutoDiscount, discountTiers, loading: discountLoading, failed: discountFailed, refetch: refreshDiscounts } = useDiscountTiers();
  const { getProductPromotion, loading: promotionsLoading, failed: promotionsFailed, refetch: refreshPromotions } = useSharedPromotions();
  const {
    cart: savedCart, products, productsLoading, productsError, refetchProducts,
    updateCartQuantity, removeFromCart, removeBundle, clearCart,
  } = useStore();
  const hasBundles = savedCart.some(item => item.bundleInstanceId);
  const { bundles, loading: bundlesLoading, failed: bundlesFailed, refetch: refreshBundles } = useBundles(false, hasBundles);

  const [selectedAddress, setSelectedAddress] = useState<DeliveryAddress | undefined>(undefined);
  const [quoteChanged, setQuoteChanged] = useState(false);
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [openNoteItems, setOpenNoteItems] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  
  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState<{ validation: CouponValidation; subtotal: number } | null>(null);

  // Refresh local snapshots without losing a removed item before its owner
  // can see and remove it. Never allow a missing item to reach confirmation.
  const byId = new Map(products.map(p => [p.id, p]));
  const offers = new Map(bundles.map(b => [b.id, b]));
  const cart = savedCart.map(item => {
    const product = byId.get(item.product.id);
    const variant = product?.variants?.find(v => v.id === item.selectedVariant?.id);
    const unavailable = !product || (item.selectedVariant && !variant);
    return {
      ...item,
      product: product ?? item.product,
      selectedVariant: variant ?? item.selectedVariant,
      stock: unavailable ? 0 : Number(variant?.stock ?? product.stock ?? 0),
    };
  });
  const cartItems = cart.map(item => ({
    productId: item.product.id,
    variantId: item.selectedVariant?.id,
    quantity: item.quantity,
    bundleId: item.bundleId,
    bundleInstanceId: item.bundleInstanceId,
  }));
  const quote = priceCart(cartItems.map((line, index) => {
    const item = cart[index];
    return {
      ...line,
      stock: item.stock,
      price: Number(item.selectedVariant?.price ?? item.product.price),
      promotion: getProductPromotion(item.product.id, item.product.category)?.discountPercentage,
    };
  }), offers);
  const { subtotal, bundleDiscount } = quote;
  const deliveryPrice = selectedAddress ? getDeliveryPrice(selectedAddress.province, subtotal) : 0;
  const baseDeliveryPrice = selectedAddress ? getDeliveryPrice(selectedAddress.province) : 0;
  const deliveryException = deliveryPrices.some(d => d.province === selectedAddress?.province && d.isException);
  const hasDeliveryDiscount = baseDeliveryPrice > 0 && deliveryPrice < baseDeliveryPrice;
  const couponValidation = coupon?.subtotal === subtotal ? coupon.validation : null;
  const { couponDiscount, autoDiscount, total } = orderTotals(
    subtotal, couponValidation ? applyCoupon(subtotal, couponValidation) : 0,
    calculateAutoDiscount(subtotal), deliveryPrice,
  );
  const pricingLoading = productsLoading || deliveryLoading || promotionsLoading || discountLoading ||
    (bundlesLoading && cart.some(item => item.bundleInstanceId));
  const pricingError = productsError || deliveryError || discountFailed || promotionsFailed ||
    (bundlesFailed && cart.some(item => item.bundleInstanceId));
  const unavailable = cart.some((item, index) => quote.remainingStock[index] < 0 ||
    (item.bundleInstanceId && !quote.intact.has(item.bundleInstanceId)));
  const canSubmit = user && selectedAddress && cart.length > 0 && !isSubmitting && !couponLoading &&
    !pricingLoading && !pricingError && !unavailable && !quoteChanged;
  const refreshCart = async () => {
    setQuoteChanged(false);
    setCoupon(null);
    await Promise.all([refetchProducts(), refreshBundles(), refreshDelivery(), refreshDiscounts(), refreshPromotions()]);
  };

  const toggleItemNote = (itemKey: string) => {
    setOpenNoteItems(prev => ({ ...prev, [itemKey]: !prev[itemKey] }));
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    const result = await validateCoupon(couponCode.trim(), subtotal);
    setCoupon(result.isValid ? { validation: result, subtotal } : null);
    if (result.isValid) {
      toast({ title: t('couponApplied'), description: result.code });
    } else {
      toast({ title: t('couponInvalid'), description: result.message, variant: 'destructive' });
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setCoupon(null);
  };

  const handleConfirmOrder = () => {
    if (!selectedAddress) {
      toast({
        title: t('error'),
        description: t('addDeliveryAddress'),
        variant: 'destructive',
      });
      return;
    }

    if (cart.length === 0) {
      toast({
        title: t('cartEmpty'),
        description: t('addProductsFirst'),
        variant: 'destructive',
      });
      return;
    }

    setShowConfirmDialog(true);
  };

  const handleSubmitOrder = async () => {
    if (!canSubmit || submitting.current) return;
    submitting.current = true;
    setShowConfirmDialog(false);
    setIsSubmitting(true);

    try {
      const allNotes = orderItemNotes(cart, itemNotes);
      const customerAddress = [selectedAddress.province, selectedAddress.nearestLandmark, selectedAddress.fullAddress]
        .filter(Boolean).join(' - ');

      // Call server-side edge function to create order securely
      const { data: orderResult, error: fnError } = await supabase.functions.invoke('create-order', {
        body: {
          items: cartItems,
          expectedTotal: total,
          customerName: selectedAddress.name,
          customerPhone: selectedAddress.phone,
          customerAddress,
          province: selectedAddress.province,
          notes: allNotes || undefined,
          couponCode: couponValidation?.isValid ? couponValidation.code : undefined,
        },
      });

      if (fnError?.context?.status === 409) {
        setQuoteChanged(true);
        toast({ title: t('checkCart'), variant: 'destructive' });
        return;
      }
      if (fnError || !orderResult?.success) throw fnError ?? new Error(t('error'));

      clearCart();
      void refetchProducts();
      setItemNotes({});
      
      onSuccess(orderResult.orderNumber);
      window.scrollTo(0, 0);
    } catch {
      toast({ title: t('cartCheckoutFailed'), variant: 'destructive' });
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  // Success screen
  if (successOrderId) {
    return (
      <div className="min-h-screen relative">
        <CloudBackground />
        <Header />
        <main className="relative z-10 mx-auto max-w-[1280px] px-4 pt-5 sm:pt-8 lg:px-8 pb-32">
          <Card className="max-w-md mx-auto text-center py-12" style={{ borderRadius: '25px' }}>
            <CardContent className="space-y-6">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle size={48} className="text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground mb-2">{t('orderSuccess')}</h1>
                <p className="text-muted-foreground">{t('orderNumberLabel')} {successOrderId}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                {t('willContactYou')}
              </p>

              {/* Review reminder */}
              <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-amber-500/10 border border-amber-500/20 rounded-2xl p-4 text-right space-y-2">
                <div className="flex items-center gap-2 justify-center">
                  <Star size={20} className="text-amber-500 fill-amber-500" />
                  <h3 className="font-bold text-foreground text-sm">{t('dontForgetReview')}</h3>
                  <Star size={20} className="text-amber-500 fill-amber-500" />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed text-center">
                  {t('reviewRewardHint')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Camera size={16} />
                    <span>{t('photosEqualGift')}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Video size={16} />
                    <span>{t('videoEqualBiggerGift')}</span>
                  </div>
                </div>
              </div>

              <div className="grid gap-3">
                <Button asChild size="lg" className="rounded-xl font-bold text-base">
                  <Link to="/profile?tab=orders">{t('myOrders')}</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="rounded-xl font-bold text-base">
                  <Link to="/">{t('backToShop')}</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 mx-auto max-w-[1280px] px-4 pt-5 sm:pt-8 lg:px-8 pb-32">
        {/* Back button */}
        <Link to="/" className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary mb-2 sm:mb-4 transition-colors">
          <ArrowRight size={20} className="ltr:rotate-180" />
          <span>{t('backToShopping')}</span>
        </Link>

        <div className="flex flex-wrap gap-x-2.5 gap-y-1 items-center mb-4 sm:mb-6">
          <ShoppingCart size={26} className="text-primary" />
          <h1 className="text-2xl sm:text-3xl font-extrabold">{t('shoppingCart')}</h1>
          <a href="#cart-summary" className="lg:hidden ms-auto min-h-10 text-sm font-bold text-primary inline-flex items-center gap-1.5">
            {t('cartReview')}<ArrowDown size={16} />
          </a>
        </div>
        <fieldset disabled={isSubmitting} className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(360px,36%)] items-start">
            <div className="min-w-0 space-y-5">
              <section aria-label={t('shoppingCart')} className="rounded-3xl border bg-card px-4 sm:px-6 divide-y divide-border">
              {(() => {
                // Build render groups: each group is either { type: 'single', item } or { type: 'bundle', instanceId, items, title, bundlePrice, intact, savings }
                type Group =
                  | { type: 'single'; item: CartItem; index: number }
                  | { type: 'bundle'; instanceId: string; items: { item: CartItem; index: number }[]; title: string; bundlePrice: number; intact: boolean; originalSum: number };
                const groups: Group[] = [];
                const seenInstances = new Set<string>();
                cart.forEach((item, index) => {
                  if (item.bundleInstanceId) {
                    if (seenInstances.has(item.bundleInstanceId)) return;
                    seenInstances.add(item.bundleInstanceId);
                    const bundleItems = cart
                      .map((it, i) => ({ item: it, index: i }))
                      .filter(({ item: it }) => it.bundleInstanceId === item.bundleInstanceId);
                    const offer = offers.get(item.bundleId);
                    const intact = quote.intact.has(item.bundleInstanceId);
                    const originalSum = bundleItems.reduce((s, { item: it }) => s + (it.selectedVariant?.price ?? it.product.price), 0);
                    groups.push({
                      type: 'bundle',
                      instanceId: item.bundleInstanceId,
                      items: bundleItems,
                      title: offer?.title ?? t('bundle'),
                      bundlePrice: offer?.bundlePrice ?? originalSum,
                      intact,
                      originalSum,
                    });
                  } else {
                    groups.push({ type: 'single', item, index });
                  }
                });

                const renderItemCard = (item: CartItem, index: number) => {
                  const itemKey = getItemKey(item);
                  const originalPrice = item.selectedVariant?.price ?? item.product.price;
                  const price = quote.prices[index];
                  const name = item.selectedVariant ? `${productLabel(item)} (${item.selectedVariant.name})` : productLabel(item);
                  return (
                    <article key={itemKey} className="py-4 sm:py-5">
                        <div className="flex gap-3.5 sm:gap-5">
                          <img
                            src={item.selectedVariant?.image || item.product.image || '/logo.png'}
                            alt={productLabel(item)}
                            onError={event => imageFallback(event.currentTarget)}
                            className="size-[78px] sm:size-24 object-cover shrink-0 rounded-2xl bg-secondary"
                          />
                          <div className="flex-1 min-w-0 break-words">
                            <h2 className="text-lg font-extrabold leading-snug text-foreground sm:text-xl">
                              {byId.has(item.product.id) ? (
                                <Link className="hover:underline" state={{ fromCatalog: true }} to={`/?product=${encodeURIComponent(item.product.id)}`}>{productLabel(item)}</Link>
                              ) : productLabel(item)}
                            </h2>
                            <p className="text-sm text-muted-foreground mb-1.5">{item.product.category}</p>
                            {item.selectedVariant && (
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-4 h-4 border border-border" style={{ backgroundColor: item.selectedVariant.color, borderRadius: '50%' }} />
                                <span className="text-xs text-muted-foreground">{item.selectedVariant.name}</span>
                              </div>
                            )}
                            <div className="flex flex-wrap gap-x-2 items-baseline">
                              <span className="text-primary text-lg font-extrabold">
                                {(price * item.quantity).toLocaleString()} {t('currency')}
                              </span>
                              {price !== originalPrice && (
                                <del className="text-sm text-muted-foreground">
                                  {(originalPrice * item.quantity).toLocaleString()} {t('currency')}
                                </del>
                              )}
                              {item.quantity > 1 && (
                                <span className="basis-full text-sm text-muted-foreground">
                                  {item.quantity} × {price.toLocaleString()} {t('currency')}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="shrink-0 -me-1.5 -mt-1.5">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`${t('delete')} ${name}`}
                              onClick={() => removeFromCart(item.product.id, item.selectedVariant?.id, item.bundleInstanceId)}
                              className="text-muted-foreground hover:text-rose-700 dark:hover:text-rose-300 hover:bg-destructive/10 rounded-xl"
                            >
                              <Trash2 size={18} />
                            </Button>
                          </div>
                        </div>
                        {!pricingLoading && !pricingError && quote.remainingStock[index] < 0 && (
                          <p className="text-rose-700 dark:text-rose-300 text-sm mt-2">{t('unavailableQuantity')}</p>
                        )}
                        <div className="mt-3 sm:ms-[116px]">
                          <Collapsible className="flex flex-wrap items-center justify-between gap-2" open={!!openNoteItems[itemKey]} onOpenChange={() => toggleItemNote(itemKey)}>
                            <CollapsibleTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-10 px-0 gap-1 text-primary font-bold hover:bg-transparent hover:text-foreground">
                                <div className="flex items-center gap-1.5">
                                  <StickyNote size={16} />
                                  <span className="text-sm">{itemNotes[itemKey] ? t('editNote') : t('addNote')}</span>
                                </div>
                                <ChevronDown size={14} className={`transition-transform ${openNoteItems[itemKey] ? 'rotate-180' : ''}`} />
                              </Button>
                            </CollapsibleTrigger>
                            <div className="flex items-center gap-0.5 rounded-xl border bg-background">
                              <Button variant="ghost" size="icon" className="size-10" style={{ borderRadius: '10px' }}
                                aria-label={`${t('decreaseQuantity')} ${name}`}
                                onClick={() => updateCartQuantity(item.product.id, item.quantity - 1, item.selectedVariant?.id, item.bundleInstanceId)}>
                                <Minus size={16} />
                              </Button>
                              <span aria-live="polite" className="min-w-7 text-center font-extrabold">{item.quantity}</span>
                              <Button variant="ghost" size="icon" className="size-10" style={{ borderRadius: '10px' }}
                                aria-label={`${t('increaseQuantity')} ${name}`}
                                onClick={() => updateCartQuantity(item.product.id, item.quantity + 1, item.selectedVariant?.id, item.bundleInstanceId)}
                                disabled={pricingLoading || quote.remainingStock[index] <= 0}>
                                <Plus size={16} />
                              </Button>
                            </div>
                            <CollapsibleContent className="basis-full min-w-0 pt-1">
                              <Textarea
                                value={itemNotes[itemKey] || ''}
                                onChange={(e) => setItemNotes(prev => ({ ...prev, [itemKey]: e.target.value }))}
                                aria-label={`${t('addNote')} ${name}`}
                                placeholder={t('itemNote')}
                                style={{ borderRadius: '12px' }}
                                rows={2}
                                className="text-base"
                              />
                            </CollapsibleContent>
                          </Collapsible>
                        </div>
                    </article>
                  );
                };

                return groups.map((g) => {
                  if (g.type === 'single') {
                    return renderItemCard(g.item, g.index);
                  }
                  // Bundle frame (compact)
                  const savings = Math.max(0, g.originalSum - g.bundlePrice);
                  return (
                    <div
                      key={`bundle-${g.instanceId}`}
                      className="py-4 sm:py-5"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <Gift size={16} className="text-primary shrink-0" />
                          <span className="text-lg font-extrabold text-foreground truncate">{g.title}</span>
                          {g.intact && savings > 0 && (
                            <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300 whitespace-nowrap shrink-0">
                              -{savings.toLocaleString()} {t('currency')}
                            </span>
                          )}
                          {!pricingLoading && !pricingError && !g.intact && (
                            <span className="text-xs font-bold bg-destructive/15 text-rose-800 dark:text-rose-300 px-1.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                              {t('soldOut')}
                            </span>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-rose-700 dark:hover:text-rose-300 hover:bg-destructive/10 size-10 shrink-0 rounded-xl -me-1.5"
                          onClick={() => removeBundle(g.instanceId)}
                          aria-label={`${t('delete')} ${g.title}`}
                        >
                          <Trash2 size={18} />
                        </Button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-x-5 gap-y-1">
                        {g.items.map(({ item, index }) => (
                          <div
                            key={`${g.instanceId}-${item.product.id}-${item.selectedVariant?.id || 'd'}`}
                            className="flex items-center gap-3 py-1.5 min-w-0"
                          >
                            <img
                              src={item.selectedVariant?.image || item.product.image || '/logo.png'}
                              alt={productLabel(item)}
                              onError={event => imageFallback(event.currentTarget)}
                              className="size-14 rounded-xl bg-secondary object-cover shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-base font-bold text-foreground truncate">{productLabel(item)}</p>
                              <p className="text-sm text-muted-foreground">
                                {quote.prices[index].toLocaleString()} {t('currency')}
                                {!pricingLoading && !pricingError && quote.remainingStock[index] < 0 && (
                                  <span className="text-rose-700 dark:text-rose-300 block">{t('unavailableQuantity')}</span>
                                )}
                              </p>
                            </div>
                            <span className="text-sm font-bold text-muted-foreground shrink-0">×{item.quantity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );

                });
              })()}
              </section>
              {/* Address Selection */}
              <Card style={{ borderRadius: '25px' }}>
                <CardContent className="p-4 sm:p-6">
                  <AddressManager
                    key={user?.id}
                    selectable
                    selectedId={selectedAddress?.id}
                    onSelect={setSelectedAddress}
                  />
                </CardContent>
              </Card>

            </div>
            <div id="cart-summary" className="min-w-0 space-y-4 scroll-mt-36 lg:sticky lg:top-24">
              {/* Order Summary */}
              <Card style={{ borderRadius: '25px' }}>
                <CardHeader className="px-4 pt-5 pb-4 sm:px-6">
                  <CardTitle className="text-xl font-extrabold flex items-center gap-2.5">
                    <ReceiptText size={22} className="text-primary" />
                    {t('orderSummary')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 sm:px-6 space-y-3 tabular-nums">
                  {/* Progress Bar */}
                  {!pricingLoading && !pricingError && (
                    <CartProgressBar
                      subtotal={subtotal}
                      baseDeliveryPrice={baseDeliveryPrice}
                      deliveryTiers={selectedAddress && !deliveryException ? deliveryTiers : []}
                      discountTiers={discountTiers}
                    />
                  )}
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t('itemsCount')}</span>
                    <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
                  </div>
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>{t('subtotal')}</span>
                    <span>{(subtotal + bundleDiscount).toLocaleString()} {t('currency')}</span>
                  </div>

                  {bundleDiscount > 0 && (
                    <div className="flex flex-wrap gap-x-2 justify-between text-emerald-800 dark:text-emerald-300">
                      <span className="flex items-center gap-1">
                        <Gift size={14} />
                        {t('bundleDiscount')}
                      </span>
                      <span className="font-bold">-{bundleDiscount.toLocaleString()} {t('currency')}</span>
                    </div>
                  )}

                  {autoDiscount > 0 && (
                    <div className="flex flex-wrap gap-x-2 justify-between text-emerald-800 dark:text-emerald-300">
                      <span className="flex items-center gap-1">
                        <Tag size={14} />
                        {t('autoDiscount') || 'خصم تلقائي'}
                      </span>
                      <span className="font-bold">-{autoDiscount.toLocaleString()} {t('currency')}</span>
                    </div>
                  )}

                  {/* Coupon Section */}
                  <div className="border-t pt-3">
                    {couponValidation?.isValid ? (
                      <div className="flex items-center justify-between bg-success/10 p-2 rounded-lg mb-3">
                        <div className="flex flex-wrap min-w-0 break-all items-center gap-2">
                          <Tag size={16} className="text-emerald-800 dark:text-emerald-300" />
                          <span className="text-sm font-medium">{couponValidation.code}</span>
                          <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                            -{couponDiscount.toLocaleString()} {t('currency')}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-9 shrink-0"
                          aria-label={`${t('delete')} ${t('couponCode')}`}
                          onClick={handleRemoveCoupon}
                        >
                          <X size={14} />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2 mb-3">
                        <Input
                          aria-label={t('couponCode')}
                          disabled={!user || couponLoading}
                          value={couponCode}
                          onChange={(e) => {
                            setCoupon(null);
                            setCouponCode(e.target.value.toUpperCase());
                          }}
                          onKeyDown={event => {
                            if (event.key === 'Enter' && !pricingLoading && !pricingError) handleApplyCoupon();
                          }}
                          placeholder={t('couponCode')}
                          className="flex-1 min-w-0 text-base h-11"
                          style={{ borderRadius: '10px' }}
                        />
                        <Button
                          variant="outline"
                          className="h-11 font-bold"
                          onClick={handleApplyCoupon}
                          disabled={!user || couponLoading || pricingLoading || !!pricingError || !couponCode.trim()}
                          style={{ borderRadius: '10px' }}
                        >
                          {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : t('apply')}
                        </Button>
                      </div>
                    )}
                  </div>



                  <div className="flex flex-wrap gap-2 justify-between text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin size={14} />
                      {t('deliveryFee')} ({selectedAddress?.province || t('notSpecified')})
                    </span>
                    {!selectedAddress || pricingLoading || pricingError ? (
                      <span>—</span>
                    ) : hasDeliveryDiscount ? (
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <span className="text-sm text-muted-foreground">{baseDeliveryPrice.toLocaleString()}</span>
                          <div className="absolute top-1/2 left-0 right-0 h-[1.5px] bg-destructive/60 -rotate-[8deg] rounded-full" />
                        </div>
                        <span className="font-bold text-emerald-800 dark:text-emerald-300 text-sm">
                          {deliveryPrice === 0 ? (t('free') || 'مجاني') : `${deliveryPrice.toLocaleString()} ${t('currency')}`}
                        </span>
                      </div>
                    ) : (
                      <span>
                        {deliveryPrice === 0 ? (t('free') || 'مجاني') : `${deliveryPrice.toLocaleString()} ${t('currency')}`}
                      </span>
                    )}
                  </div>
                  <div className="border-t border-dashed pt-4">
                    <div className="flex justify-between items-baseline gap-2 flex-wrap font-extrabold text-xl">
                      <span>{t('total')}</span>
                      <span className="text-primary text-2xl" aria-live="polite">
                        {pricingLoading ? t('loading') : pricingError ? '—' : `${total.toLocaleString()} ${t('currency')}`}
                      </span>
                    </div>
                  </div>

                  {(quoteChanged || pricingError) && (
                    <div role="alert" className="space-y-2">
                      <p className="text-sm text-rose-700 dark:text-rose-300">{t(pricingError ? 'pricingError' : 'checkCart')}</p>
                      <Button disabled={pricingLoading} variant="outline" onClick={refreshCart}>{t('updateCart')}</Button>
                    </div>
                  )}
                  {user && !selectedAddress && (
                    <p className="text-muted-foreground text-sm">{t('addDeliveryAddress')}</p>
                  )}
                  {!user ? (
                    <Button asChild className="w-full"><Link to="/auth?redirect=cart">{t('login')}</Link></Button>
                  ) : <Button
                    className="w-full mt-4 min-h-12 text-base font-extrabold motion-safe:transition-transform motion-safe:active:scale-[0.98]"
                    size="lg"
                    onClick={handleConfirmOrder}
                    disabled={!canSubmit}
                    style={{ borderRadius: '20px' }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                        {t('submitting')}
                      </>
                    ) : (
                      <>
                        {t('confirmOrder')} <ArrowRight size={18} className="rtl:rotate-180" />
                      </>
                    )}
                  </Button>}
                </CardContent>
              </Card>
            </div>
        </fieldset>
      </main>



      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent className="w-[calc(100%-2rem)]" style={{ borderRadius: '25px' }}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmOrderTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('confirmOrderMessage')}
              <span className="block mt-4 font-bold text-foreground break-words">{selectedAddress?.name} · <bdi dir="ltr">{selectedAddress?.phone}</bdi></span>
              <span className="block mt-1 mb-4 break-words">{[selectedAddress?.province, selectedAddress?.nearestLandmark, selectedAddress?.fullAddress].filter(Boolean).join(' · ')}</span>
              <strong className="block text-foreground">{t('total')} {total.toLocaleString()} {t('currency')}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel style={{ borderRadius: '15px' }}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={!canSubmit} onClick={handleSubmitOrder} style={{ borderRadius: '15px' }}>
              {t('confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Cart;