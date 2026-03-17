import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Minus, Plus, Cloud, ArrowRight, MapPin, StickyNote, ChevronDown, Loader2, CheckCircle, Tag, X, Star } from 'lucide-react';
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
import { usePromotions } from '@/hooks/usePromotions';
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
  const { getProductPromotion } = usePromotions();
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
  
  // Use tiered delivery price based on province and order subtotal
  const deliveryPrice = selectedAddress ? getDbDeliveryPrice(selectedAddress.province, subtotal) : 0;
  // Base delivery price (without tier discount) for strikethrough display
  const baseDeliveryPrice = selectedAddress ? getDbDeliveryPrice(selectedAddress.province) : 0;
  const hasDeliveryDiscount = baseDeliveryPrice > 0 && deliveryPrice < baseDeliveryPrice;
  
  const couponDiscount = couponValidation ? applyCoupon(subtotal, couponValidation) : 0;
  const autoDiscount = calculateAutoDiscount(subtotal);
  const total = subtotal - couponDiscount - autoDiscount + deliveryPrice;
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

      const orderId = `ORD${Date.now()}`;
      const customerAddress = `${selectedAddress.province} - ${selectedAddress.nearestLandmark}${selectedAddress.fullAddress ? ` - ${selectedAddress.fullAddress}` : ''}`;

      // Prepare items for database with promotion-discounted prices
      const itemsForDb = cart.map(item => {
        const discountedPrice = getItemPrice(item);
        const originalPrice = getItemOriginalPrice(item);
        const promotion = getItemPromotion(item);
        return {
          product: {
            id: item.product.id,
            name: item.product.name,
            price: discountedPrice,
            originalPrice: promotion ? originalPrice : undefined,
            promotionName: promotion?.name,
            cost: item.selectedVariant?.cost ?? item.product.cost ?? 0,
            image: item.product.image,
          },
          quantity: item.quantity,
          selectedVariant: item.selectedVariant ? {
            id: item.selectedVariant.id,
            name: item.selectedVariant.name,
            price: item.selectedVariant.price,
            cost: item.selectedVariant.cost,
          } : undefined,
        };
      });

      // Save order to database - note includes coupon and auto discount info
      let orderNoteWithCoupon = allNotes || '';
      if (couponValidation?.isValid) {
        orderNoteWithCoupon += `${orderNoteWithCoupon ? ' | ' : ''}كوبون: ${couponValidation.code} (خصم ${couponDiscount.toLocaleString()} د.ع)`;
      }
      if (autoDiscount > 0) {
        orderNoteWithCoupon += `${orderNoteWithCoupon ? ' | ' : ''}خصم تلقائي: ${autoDiscount.toLocaleString()} د.ع`;
      }

      const { error: dbError } = await supabase.from('orders').insert({
        order_number: orderId,
        customer_name: selectedAddress.name,
        customer_phone: selectedAddress.phone,
        customer_address: customerAddress,
        province: selectedAddress.province,
        delivery_price: deliveryPrice,
        notes: orderNoteWithCoupon || null,
        status: 'pending',
        total_price: total,
        total_cost: totalCost ?? 0,
        items: itemsForDb,
        user_id: user?.id || null,
      });

      if (dbError) {
        console.error('Error saving order:', dbError);
        throw new Error(t('error'));
      }

      // Deduct stock for each item in the order using server-side function
      for (const item of cart) {
        await supabase.rpc('deduct_stock', {
          p_product_id: item.product.id,
          p_quantity: item.quantity,
          p_variant_id: item.selectedVariant?.id || null,
        });
      }

      // Increment coupon usage if applied
      if (couponValidation?.isValid) {
        await incrementUsage(couponValidation.code);
      }

      // Send Telegram notification (don't wait for it)
      supabase.functions.invoke('telegram-notify', {
        body: {
          orderId,
          customerName: selectedAddress.name,
          customerPhone: selectedAddress.phone,
          customerAddress,
          province: selectedAddress.province,
          totalPrice: total,
          couponDiscount: couponDiscount > 0 ? couponDiscount : undefined,
          itemsCount: cart.reduce((sum, item) => sum + item.quantity, 0),
          items: cart.map(item => ({
            name: item.product.name + (item.selectedVariant ? ` (${item.selectedVariant.name})` : ''),
            quantity: item.quantity,
            price: (item.selectedVariant?.price ?? item.product.price) * item.quantity,
          })),
        },
      }).then(res => {
        if (res.error) console.error('Telegram notification error:', res.error);
        else console.log('Telegram notification sent');
      });

      clearCart();
      setOrderNotes('');
      setItemNotes({});
      
      setSuccessOrderId(orderId);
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
              {cart.map((item, index) => {
                const itemKey = getItemKey(item.product.id, item.selectedVariant?.id);
                return (
                  <Card 
                    key={itemKey} 
                    className="overflow-hidden"
                    style={{ borderRadius: '20px' }}
                  >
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
                              <div 
                                className="w-4 h-4 border border-border"
                                style={{ 
                                  backgroundColor: item.selectedVariant.color,
                                  borderRadius: '50%',
                                }}
                              />
                              <span className="text-xs text-muted-foreground">
                                {item.selectedVariant.name}
                              </span>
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
                            onClick={() => removeFromCart(item.product.id, item.selectedVariant?.id)}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 size={18} />
                          </Button>

                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              style={{ borderRadius: '10px' }}
                              onClick={() => updateCartQuantity(item.product.id, item.quantity - 1, item.selectedVariant?.id)}
                            >
                              <Minus size={14} />
                            </Button>
                            <span className="w-8 text-center font-bold">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              style={{ borderRadius: '10px' }}
                              onClick={() => updateCartQuantity(item.product.id, item.quantity + 1, item.selectedVariant?.id)}
                              disabled={item.quantity >= (item.selectedVariant?.stock ?? item.product.stock)}
                            >
                              <Plus size={14} />
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Item Note Button - Below Product */}
                      <div className="mt-3 pt-3 border-t border-border">
                        <Collapsible open={openNoteItems[itemKey]} onOpenChange={() => toggleItemNote(itemKey)}>
                          <CollapsibleTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="w-full justify-between p-2 h-auto text-muted-foreground hover:text-foreground"
                            >
                              <div className="flex items-center gap-2">
                                <StickyNote size={14} />
                                <span className="text-sm">
                                  {itemNotes[itemKey] ? t('editNote') : t('addNote')}
                                </span>
                              </div>
                              <ChevronDown 
                                size={14} 
                                className={`transition-transform ${openNoteItems[itemKey] ? 'rotate-180' : ''}`}
                              />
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
                    </CardContent>
                  </Card>
                );
              })}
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
                    {autoDiscount > 0 ? (
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <span className="text-[11px] text-muted-foreground/60">{subtotal.toLocaleString()}</span>
                          <div className="absolute top-1/2 left-0 right-0 h-[1.5px] bg-destructive/60 -rotate-[8deg] rounded-full" />
                        </div>
                        <span className="font-bold text-amber-600 dark:text-amber-400 text-sm">
                          {(subtotal - autoDiscount).toLocaleString()} {t('currency')}
                        </span>
                      </div>
                    ) : (
                      <span>{subtotal.toLocaleString()} {t('currency')}</span>
                    )}
                  </div>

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