import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Minus, Plus, Cloud, ArrowRight, MapPin, StickyNote, ChevronDown, Loader2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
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
import SupportChat from '@/components/SupportChat';
import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/hooks/useAuth';
import { useAddresses } from '@/hooks/useAddresses';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { supabase } from '@/integrations/supabase/client';
import { Order, DeliveryAddress, CartItem } from '@/types';

const Cart = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { 
    cart, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart, 
    getCartTotal,
    addresses,
    getDefaultAddress,
    getDeliveryPrice,
  } = useStore();
  
  const [selectedAddress, setSelectedAddress] = useState<DeliveryAddress | undefined>(getDefaultAddress());
  const [orderNotes, setOrderNotes] = useState('');
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const [openNoteItems, setOpenNoteItems] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [successOrderId, setSuccessOrderId] = useState('');

  const subtotal = getCartTotal();
  const deliveryPrice = selectedAddress ? getDeliveryPrice(selectedAddress.province) : 0;
  const total = subtotal + deliveryPrice;
  const totalCost = cart.reduce((sum, item) => {
    const cost = item.selectedVariant?.cost ?? item.product.cost;
    return sum + cost * item.quantity;
  }, 0);

  const getItemKey = (productId: string, variantId?: string) => {
    return `${productId}-${variantId || 'default'}`;
  };

  const toggleItemNote = (itemKey: string) => {
    setOpenNoteItems(prev => ({ ...prev, [itemKey]: !prev[itemKey] }));
  };

  const handleConfirmOrder = () => {
    if (!selectedAddress) {
      toast({
        title: 'خطأ',
        description: 'يرجى إضافة عنوان توصيل',
        variant: 'destructive',
      });
      return;
    }

    if (cart.length === 0) {
      toast({
        title: 'السلة فارغة',
        description: 'أضف منتجات إلى السلة أولاً',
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

      // Prepare items for database (simplified)
      const itemsForDb = cart.map(item => ({
        product: {
          id: item.product.id,
          name: item.product.name,
          price: item.selectedVariant?.price ?? item.product.price,
          cost: item.selectedVariant?.cost ?? item.product.cost,
          image: item.product.image,
        },
        quantity: item.quantity,
        selectedVariant: item.selectedVariant ? {
          id: item.selectedVariant.id,
          name: item.selectedVariant.name,
          price: item.selectedVariant.price,
          cost: item.selectedVariant.cost,
        } : undefined,
      }));

      // Save order to database
      const { error: dbError } = await supabase.from('orders').insert({
        order_number: orderId,
        customer_name: selectedAddress.name,
        customer_phone: selectedAddress.phone,
        customer_address: customerAddress,
        province: selectedAddress.province,
        delivery_price: deliveryPrice,
        notes: allNotes || null,
        status: 'pending',
        total_price: total,
        total_cost: totalCost,
        items: itemsForDb,
        user_id: user?.id || null,
      });

      if (dbError) {
        console.error('Error saving order:', dbError);
        throw new Error('فشل في حفظ الطلب');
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
        title: 'خطأ',
        description: error.message || 'حدث خطأ أثناء إرسال الطلب',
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
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle size={48} className="text-green-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">تم إرسال طلبك بنجاح!</h2>
                <p className="text-muted-foreground">رقم الطلب: {successOrderId}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                سنتواصل معك قريباً لتأكيد الطلب والتوصيل
              </p>
              <Link to="/">
                <Button size="lg" style={{ borderRadius: '20px' }}>
                  العودة للتسوق
                </Button>
              </Link>
            </CardContent>
          </Card>
        </main>
        <SupportChat />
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
          <span>العودة للتسوق</span>
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <Cloud size={36} className="text-primary fill-primary/30" />
          <h1 className="text-3xl font-bold text-foreground">سلة التسوق</h1>
        </div>

        {cart.length === 0 ? (
          <Card className="text-center py-12" style={{ borderRadius: '25px' }}>
            <CardContent>
              <ShoppingCart size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground text-lg mb-4">سلة التسوق فارغة</p>
              <Link to="/">
                <Button style={{ borderRadius: '20px' }}>تصفح المنتجات</Button>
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
                          <p className="text-primary font-bold">
                            {(item.selectedVariant?.price ?? item.product.price).toLocaleString()} د.ع
                          </p>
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
                                  {itemNotes[itemKey] ? 'تعديل الملاحظة' : 'إضافة ملاحظة'}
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
                              placeholder="ملاحظة خاصة بهذا المنتج..."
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

              {/* Order Summary */}
              <Card style={{ borderRadius: '25px' }}>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Cloud size={20} className="text-primary fill-primary/20" />
                    ملخص الطلب
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-muted-foreground">
                    <span>عدد المنتجات</span>
                    <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>المجموع الفرعي</span>
                    <span>{subtotal.toLocaleString()} د.ع</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin size={14} />
                      التوصيل ({selectedAddress?.province || 'غير محدد'})
                    </span>
                    <span>{deliveryPrice.toLocaleString()} د.ع</span>
                  </div>
                  <div className="border-t pt-3">
                    <div className="flex justify-between font-bold text-lg">
                      <span>الإجمالي</span>
                      <span className="text-primary">{total.toLocaleString()} د.ع</span>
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
                        جاري الإرسال...
                      </>
                    ) : (
                      'تأكيد الطلب'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Confirm Order Dialog */}
        <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <AlertDialogContent style={{ borderRadius: '25px' }}>
            <AlertDialogHeader>
              <AlertDialogTitle>تأكيد الطلب</AlertDialogTitle>
              <AlertDialogDescription className="space-y-2">
                <p>هل أنت متأكد من إتمام الطلب؟</p>
                <div className="bg-muted p-3 mt-3" style={{ borderRadius: '12px' }}>
                  <div className="flex justify-between text-sm">
                    <span>عدد المنتجات:</span>
                    <span className="font-medium">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span>الإجمالي:</span>
                    <span className="font-bold text-primary">{total.toLocaleString()} د.ع</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span>التوصيل إلى:</span>
                    <span className="font-medium">{selectedAddress?.province}</span>
                  </div>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel style={{ borderRadius: '12px' }}>إلغاء</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleSubmitOrder}
                style={{ borderRadius: '12px' }}
              >
                تأكيد وإرسال الطلب
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
      
      <SupportChat />
    </div>
  );
};

export default Cart;
