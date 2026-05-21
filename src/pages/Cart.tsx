import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Minus, Plus, Cloud, ArrowRight, MapPin, StickyNote, ChevronDown, Loader2, CheckCircle, Tag, X, Star, Package2, Gift } from 'lucide-react';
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
import { useAddresses } from '@/hooks/useAddresses';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { useValidateCoupon, CouponValidation } from '@/hooks/useValidateCoupon';
import { useDiscountTiers } from '@/hooks/useDiscountTiers';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Order, DeliveryAddress, CartItem } from '@/types';
import CartProgressBar from '@/components/CartProgressBar';

const Cart = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { deliveryPrices, loading: deliveryLoading, getDeliveryPrice: getDbDeliveryPrice } = useDeliveryPrices();
  const { validateCoupon, applyCoupon, incrementUsage, loading: couponLoading } = useValidateCoupon();
  const { calculateAutoDiscount } = useDiscountTiers();
  const { getProductPromotion } = useSharedPromotions();
  const { 
    cart, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart, 
    getCartTotal,
  } = useStore();
  
  const [selectedAddress, setSelectedAddress] = useState<DeliveryAddress | undefined>(undefined);
  const [orderNotes, setOrderNotes] = useState('');
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [openNoteItems, setOpenNoteItems] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [successOrderId, setSuccessOrderId] = useState('');
  
  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [couponValidation, setCouponValidation] = useState<CouponValidation | null>(null);

  // Helper to get discounted price for a cart item
  const getItemPrice = (item: CartItem) => {
    const basePrice = item.selectedVariant?.price ?? item.product.price;
    const promotion = getProductPromotion(item.product.id, item.product.category);
    if (promotion) {
      return Math.round(basePrice * (1 - promotion.discountPercentage / 100));
    }
    return basePrice;
  };

  const getItemOriginalPrice = (item: CartItem) => {
    return item.selectedVariant?.price ?? item.product.price;
  };

  const getItemPromotion = (item: CartItem) => {
    return getProductPromotion(item.product.id, item.product.category);
  };

  const subtotal = cart.reduce((sum, item) => sum + getItemPrice(item) * item.quantity, 0);

  // Bundle discount: only applies when an instance is intact
  // (all original products present, qty=1 each, bundle metadata still attached)
  const bundleDiscount = (() => {
    const groups = new Map<string, CartItem[]>();
    cart.forEach((it) => {
      if (it.bundleInstanceId) {
        const list = groups.get(it.bundleInstanceId) || [];
        list.push(it);
        groups.set(it.bundleInstanceId, list);
      }
    });
    let total = 0;
    groups.forEach((list) => {
      const sample = list[0];
      const requiredIds = sample.bundleProductIds || [];
      const presentIds = list.map((x) => x.product.id);
      const allPresent = requiredIds.length > 0 && requiredIds.every((id) => presentIds.includes(id)) && list.length === requiredIds.length;
      const allQtyOne = list.every((x) => x.quantity === 1);
      if (allPresent && allQtyOne && typeof sample.bundlePrice === 'number') {
        const originalSum = list.reduce((s, x) => s + (x.selectedVariant?.price ?? x.product.price), 0);
        const discount = Math.max(0, originalSum - sample.bundlePrice);
        total += discount;
      }
    });
    return total;
  })();

  // Use tiered delivery price based on (subtotal - bundleDiscount)
  const effectiveSubtotal = subtotal - bundleDiscount;
  const deliveryPrice = selectedAddress ? getDbDeliveryPrice(selectedAddress.province, effectiveSubtotal) : 0;
  // Base delivery price (without tier discount) for strikethrough display
  const baseDeliveryPrice = selectedAddress ? getDbDeliveryPrice(selectedAddress.province) : 0;
  const hasDeliveryDiscount = baseDeliveryPrice > 0 && deliveryPrice < baseDeliveryPrice;

  const couponDiscount = couponValidation ? applyCoupon(effectiveSubtotal, couponValidation) : 0;
  const autoDiscount = calculateAutoDiscount(effectiveSubtotal);
  const total = subtotal - bundleDiscount - couponDiscount - autoDiscount + deliveryPrice;
  const totalCost = cart.reduce((sum, item) => {
    const cost = item.selectedVariant?.cost ?? item.product.cost ?? 0;
    return sum + cost * item.quantity;
  }, 0) || 0;

  const getItemKey = (productId: string, variantId?: string) => {
    return `${productId}-${variantId || 'default'}`;
  };

  const toggleItemNote = (itemKey: string) => {
    setOpenNoteItems(prev => ({ ...prev, [itemKey]: !prev[itemKey] }));
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    const result = await validateCoupon(couponCode, subtotal);
    setCouponValidation(result);
    if (result.isValid) {
      toast({ title: 'تم تطبيق الكوبون', description: `خصم ${result.type === 'percentage' ? `${result.discount}%` : `${result.discount.toLocaleString()} د.ع`}` });
    } else {
      toast({ title: 'كوبون غير صالح', description: result.message, variant: 'destructive' });
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setCouponValidation(null);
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
    setShowConfirmDialog(false);
    setIsSubmitting(true);

    try {
      // Combine item notes with order notes
      const allNotes = [
        orderNotes,
        ...Object.entries(itemNotes)
          .filter(([_, note]) => note.trim())
          .map(([key, note]) => {
            const item = cart.find(i => getItemKey(i.product.id, i.selectedVariant?.id) === key);
            return item ? `${item.product.name}: ${note}` : '';
          })
          .filter(Boolean)
      ].filter(Boolean).join(' | ');

      const customerAddress = `${selectedAddress.province} - ${selectedAddress.nearestLandmark}${selectedAddress.fullAddress ? ` - ${selectedAddress.fullAddress}` : ''}`;

      // Prepare cart items for server-side processing (only IDs and quantities)
      const cartItems = cart.map(item => ({
        productId: item.product.id,
        variantId: item.selectedVariant?.id || undefined,
        quantity: item.quantity,
        bundleId: item.bundleId || undefined,
        bundleInstanceId: item.bundleInstanceId || undefined,
      }));

      // Call server-side edge function to create order securely
      const { data: orderResult, error: fnError } = await supabase.functions.invoke('create-order', {
        body: {
          items: cartItems,
          customerName: selectedAddress.name,
          customerPhone: selectedAddress.phone,
          customerAddress,
          province: selectedAddress.province,
          notes: allNotes || undefined,
          couponCode: couponValidation?.isValid ? couponValidation.code : undefined,
        },
      });

      if (fnError) {
        console.error('Error creating order:', fnError);
        throw new Error(t('error'));
      }

      if (!orderResult?.success) {
        console.error('Order creation failed:', orderResult?.error);
        throw new Error(orderResult?.error || t('error'));
      }

      clearCart();
      setOrderNotes('');
      setItemNotes({});
      
      setSuccessOrderId(orderResult.orderNumber);
      setOrderSuccess(true);
    } catch (error: any) {
      console.error('Order submission error:', error);
      toast({
        title: t('error'),
        description: error.message || t('error'),
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success screen
  if (orderSuccess) {
    return (
      <div className="min-h-screen relative">
        <CloudBackground />
        <Header />
        <main className="relative z-10 container mx-auto px-4 py-8">
          <Card className="max-w-md mx-auto text-center py-12" style={{ borderRadius: '25px' }}>
            <CardContent className="space-y-6">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle size={48} className="text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">{t('orderSuccess')}</h2>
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
                <div className="flex items-center justify-center gap-4 pt-1">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <span>📸</span>
                    <span>{t('photosEqualGift')}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <span>🎬</span>
                    <span>{t('videoEqualBiggerGift')}</span>
                  </div>
                </div>
              </div>

              <Link to="/">
                <Button size="lg" style={{ borderRadius: '20px' }}>
                  {t('backToShop')}
                </Button>
              </Link>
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

      <main className="relative z-10 container mx-auto px-4 py-8">
        {/* Back button */}
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowRight size={20} />
          <span>{t('backToShopping')}</span>
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <Cloud size={36} className="text-primary fill-primary/30" />
          <h1 className="text-3xl font-bold text-foreground">{t('shoppingCart')}</h1>
        </div>

        {cart.length === 0 ? (
          <Card className="text-center py-12" style={{ borderRadius: '25px' }}>
            <CardContent>
              <ShoppingCart size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground text-lg mb-4">{t('cartEmpty')}</p>
              <Link to="/">
                <Button style={{ borderRadius: '20px' }}>{t('browseProducts')}</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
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
                    const requiredIds = item.bundleProductIds || [];
                    const presentIds = bundleItems.map(({ item: it }) => it.product.id);
                    const intact =
                      requiredIds.length > 0 &&
                      bundleItems.length === requiredIds.length &&
                      requiredIds.every((id) => presentIds.includes(id)) &&
                      bundleItems.every(({ item: it }) => it.quantity === 1);
                    const originalSum = bundleItems.reduce((s, { item: it }) => s + (it.selectedVariant?.price ?? it.product.price), 0);
                    groups.push({
                      type: 'bundle',
                      instanceId: item.bundleInstanceId,
                      items: bundleItems,
                      title: item.bundleTitle || 'بندل',
                      bundlePrice: item.bundlePrice || 0,
                      intact,
                      originalSum,
                    });
                  } else {
                    groups.push({ type: 'single', item, index });
                  }
                });

                const renderItemCard = (item: CartItem, opts?: { hideNote?: boolean }) => {
                  const itemKey = `${item.product.id}-${item.selectedVariant?.id || 'default'}-${item.bundleInstanceId || 'main'}`;
                  return (
                    <Card key={itemKey} className="overflow-hidden" style={{ borderRadius: '20px' }}>
                      <CardContent className="p-4">
                        <div className="flex gap-4">
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            className="w-24 h-24 object-cover"
                            style={{ borderRadius: '15px' }}
                          />
                          <div className="flex-1">
                            <h3 className="font-bold text-foreground mb-1">{item.product.name}</h3>
                            <p className="text-sm text-muted-foreground mb-1">{item.product.category}</p>
                            {item.selectedVariant && (
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-4 h-4 border border-border" style={{ backgroundColor: item.selectedVariant.color, borderRadius: '50%' }} />
                                <span className="text-xs text-muted-foreground">{item.selectedVariant.name}</span>
                              </div>
                            )}
                            <div className="flex flex-col">
                              {getItemPromotion(item) ? (
                                <>
                                  <span className="text-xs text-muted-foreground line-through">
                                    {getItemOriginalPrice(item).toLocaleString()} {t('currency')}
                                  </span>
                                  <span className="text-destructive font-bold">
                                    {getItemPrice(item).toLocaleString()} {t('currency')}
                                  </span>
                                </>
                              ) : (
                                <span className="text-primary font-bold">
                                  {getItemPrice(item).toLocaleString()} {t('currency')}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col items-end justify-between">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeFromCart(item.product.id, item.selectedVariant?.id, item.bundleInstanceId)}
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 size={18} />
                            </Button>
                            <div className="flex items-center gap-2">
                              <Button variant="outline" size="icon" className="h-8 w-8" style={{ borderRadius: '10px' }}
                                onClick={() => updateCartQuantity(item.product.id, item.quantity - 1, item.selectedVariant?.id, item.bundleInstanceId)}>
                                <Minus size={14} />
                              </Button>
                              <span className="w-8 text-center font-bold">{item.quantity}</span>
                              <Button variant="outline" size="icon" className="h-8 w-8" style={{ borderRadius: '10px' }}
                                onClick={() => updateCartQuantity(item.product.id, item.quantity + 1, item.selectedVariant?.id, item.bundleInstanceId)}
                                disabled={item.quantity >= (item.selectedVariant?.stock ?? item.product.stock)}>
                                <Plus size={14} />
                              </Button>
                            </div>
                          </div>
                        </div>
                        {!opts?.hideNote && (
                          <div className="mt-3 pt-3 border-t border-border">
                            <Collapsible open={openNoteItems[itemKey]} onOpenChange={() => toggleItemNote(itemKey)}>
                              <CollapsibleTrigger asChild>
                                <Button variant="ghost" size="sm" className="w-full justify-between p-2 h-auto text-muted-foreground hover:text-foreground">
                                  <div className="flex items-center gap-2">
                                    <StickyNote size={14} />
                                    <span className="text-sm">{itemNotes[itemKey] ? t('editNote') : t('addNote')}</span>
                                  </div>
                                  <ChevronDown size={14} className={`transition-transform ${openNoteItems[itemKey] ? 'rotate-180' : ''}`} />
                                </Button>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="pt-2">
                                <Textarea
                                  value={itemNotes[itemKey] || ''}
                                  onChange={(e) => setItemNotes(prev => ({ ...prev, [itemKey]: e.target.value }))}
                                  placeholder={t('itemNote')}
                                  style={{ borderRadius: '12px' }}
                                  rows={2}
                                  className="text-sm"
                                />
                              </CollapsibleContent>
                            </Collapsible>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                };

                return groups.map((g) => {
                  if (g.type === 'single') {
                    return renderItemCard(g.item);
                  }
                  // Bundle frame (compact)
                  const savings = Math.max(0, g.originalSum - g.bundlePrice);
                  return (
                    <div
                      key={`bundle-${g.instanceId}`}
                      className="relative rounded-2xl border-2 border-primary/40 bg-primary/5 p-2.5 overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <Gift size={16} className="text-primary shrink-0" />
                          <span className="text-xs font-bold text-foreground truncate">{g.title}</span>
                          {g.intact && savings > 0 && (
                            <span className="text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                              -{savings.toLocaleString()}
                            </span>
                          )}
                          {!g.intact && (
                            <span className="text-[10px] font-bold bg-destructive/15 text-destructive px-1.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                              مفكك
                            </span>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 h-7 w-7 shrink-0"
                          onClick={() => {
                            const toRemove = g.items.map(({ item }) => ({
                              pid: item.product.id,
                              vid: item.selectedVariant?.id,
                            }));
                            const first = toRemove[0];
                            removeFromCart(first.pid, first.vid, g.instanceId);
                            setTimeout(() => {
                              toRemove.slice(1).forEach((x) => removeFromCart(x.pid, x.vid, undefined));
                            }, 0);
                          }}
                          aria-label="حذف البندل"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                      <div className="space-y-1.5">
                        {g.items.map(({ item }) => (
                          <div
                            key={`${g.instanceId}-${item.product.id}-${item.selectedVariant?.id || 'd'}`}
                            className="flex items-center gap-2 bg-card rounded-xl p-2 min-w-0"
                          >
                            <img
                              src={item.product.image}
                              alt={item.product.name}
                              className="w-12 h-12 rounded-lg object-cover shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-foreground truncate">{item.product.name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {(item.selectedVariant?.price ?? item.product.price).toLocaleString()} {t('currency')}
                              </p>
                            </div>
                            <span className="text-[11px] font-bold text-muted-foreground shrink-0">×{item.quantity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );

                });
              })()}
            </div>

            {/* Order Summary & Customer Info */}
            <div className="space-y-6">
              {/* Address Selection */}
              <Card style={{ borderRadius: '25px' }}>
                <CardContent className="p-4">
                  <AddressManager 
                    selectable 
                    selectedId={selectedAddress?.id}
                    onSelect={setSelectedAddress}
                  />
                </CardContent>
              </Card>

              {/* Progress Bar */}
              <CartProgressBar subtotal={subtotal} />

              {/* Order Summary */}
              <Card style={{ borderRadius: '25px' }}>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Cloud size={20} className="text-primary fill-primary/20" />
                    {t('orderSummary')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t('itemsCount')}</span>
                    <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
                  </div>
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>{t('subtotal')}</span>
                    <span>{subtotal.toLocaleString()} {t('currency')}</span>
                  </div>

                  {bundleDiscount > 0 && (
                    <div className="flex justify-between text-amber-600 dark:text-amber-400">
                      <span className="flex items-center gap-1">
                        <Gift size={14} />
                        خصم البندل
                      </span>
                      <span className="font-bold">-{bundleDiscount.toLocaleString()} {t('currency')}</span>
                    </div>
                  )}

                  {autoDiscount > 0 && (
                    <div className="flex justify-between text-amber-600 dark:text-amber-400">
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
                        <div className="flex items-center gap-2">
                          <Tag size={16} className="text-success" />
                          <span className="text-sm font-medium">{couponValidation.code}</span>
                          <span className="text-xs text-success">
                            -{couponDiscount.toLocaleString()} {t('currency')}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={handleRemoveCoupon}
                        >
                          <X size={14} />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2 mb-3">
                        <Input
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                          placeholder={t('couponCode')}
                          className="flex-1"
                          style={{ borderRadius: '10px' }}
                        />
                        <Button
                          variant="outline"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading || !couponCode.trim()}
                          style={{ borderRadius: '10px' }}
                        >
                          {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : t('apply')}
                        </Button>
                      </div>
                    )}
                  </div>

                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-success">
                      <span className="flex items-center gap-1">
                        <Tag size={14} />
                        {t('discount')}
                      </span>
                      <span>-{couponDiscount.toLocaleString()} {t('currency')}</span>
                    </div>
                  )}


                  <div className="flex justify-between text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin size={14} />
                      {t('deliveryFee')} ({selectedAddress?.province || t('notSpecified')})
                    </span>
                    {hasDeliveryDiscount ? (
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <span className="text-[11px] text-muted-foreground/60">{baseDeliveryPrice.toLocaleString()}</span>
                          <div className="absolute top-1/2 left-0 right-0 h-[1.5px] bg-destructive/60 -rotate-[8deg] rounded-full" />
                        </div>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                          {deliveryPrice === 0 ? (t('free') || 'مجاني') : `${deliveryPrice.toLocaleString()} ${t('currency')}`}
                        </span>
                      </div>
                    ) : (
                      <span>
                        {deliveryPrice === 0 ? (t('free') || 'مجاني') : `${deliveryPrice.toLocaleString()} ${t('currency')}`}
                      </span>
                    )}
                  </div>
                  <div className="border-t pt-3">
                    <div className="flex justify-between font-bold text-lg">
                      <span>{t('total')}</span>
                      <span className="text-primary">{total.toLocaleString()} {t('currency')}</span>
                    </div>
                  </div>

                  <Button
                    className="w-full mt-4"
                    size="lg"
                    onClick={handleConfirmOrder}
                    disabled={isSubmitting || !selectedAddress}
                    style={{ borderRadius: '20px' }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                        {t('submitting')}
                      </>
                    ) : (
                      t('confirmOrder')
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>



      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent style={{ borderRadius: '25px' }}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmOrderTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('confirmOrderMessage')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel style={{ borderRadius: '15px' }}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmitOrder} style={{ borderRadius: '15px' }}>
              {t('confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Cart;