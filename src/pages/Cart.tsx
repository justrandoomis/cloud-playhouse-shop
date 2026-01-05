import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Minus, Plus, Cloud, ArrowRight, MapPin, StickyNote, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { useToast } from '@/hooks/use-toast';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import AddressManager from '@/components/AddressManager';
import SupportChat from '@/components/SupportChat';
import { useStore } from '@/context/StoreContext';
import { Order, DeliveryAddress } from '@/types';

const Cart = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { 
    cart, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart, 
    addOrder, 
    getCartTotal,
    addresses,
    getDefaultAddress,
    getDeliveryPrice,
  } = useStore();
  
  const [selectedAddress, setSelectedAddress] = useState<DeliveryAddress | undefined>(getDefaultAddress());
  const [orderNotes, setOrderNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const subtotal = getCartTotal();
  const deliveryPrice = selectedAddress ? getDeliveryPrice(selectedAddress.province) : 0;
  const total = subtotal + deliveryPrice;
  const totalCost = cart.reduce((sum, item) => {
    const cost = item.selectedVariant?.cost ?? item.product.cost;
    return sum + cost * item.quantity;
  }, 0);

  const handleSubmitOrder = () => {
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

    setIsSubmitting(true);

    const order: Order = {
      id: `ORD${Date.now()}`,
      items: [...cart],
      customerName: selectedAddress.name,
      customerPhone: selectedAddress.phone,
      customerAddress: `${selectedAddress.province} - ${selectedAddress.nearestLandmark}${selectedAddress.fullAddress ? ` - ${selectedAddress.fullAddress}` : ''}`,
      province: selectedAddress.province,
      deliveryPrice: deliveryPrice,
      notes: orderNotes.trim() || undefined,
      status: 'pending',
      totalPrice: total,
      totalCost: totalCost,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setTimeout(() => {
      addOrder(order);
      clearCart();
      setOrderNotes('');
      setIsSubmitting(false);
      
      toast({
        title: 'تم إرسال الطلب بنجاح!',
        description: `رقم الطلب: ${order.id}`,
      });
      
      navigate('/');
    }, 1000);
  };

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
              {cart.map((item, index) => (
                <Card 
                  key={`${item.product.id}-${item.selectedVariant?.id || index}`} 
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
                  </CardContent>
                </Card>
              ))}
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

              {/* Order Notes */}
              <Card style={{ borderRadius: '25px' }}>
                <CardContent className="p-4">
                  <Collapsible open={showNotes} onOpenChange={setShowNotes}>
                    <CollapsibleTrigger asChild>
                      <Button 
                        variant="ghost" 
                        className="w-full justify-between p-0 h-auto hover:bg-transparent"
                      >
                        <div className="flex items-center gap-2">
                          <StickyNote size={18} className="text-primary" />
                          <span className="font-medium">ملاحظات على الطلب</span>
                        </div>
                        <ChevronDown 
                          size={18} 
                          className={`transition-transform ${showNotes ? 'rotate-180' : ''}`}
                        />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="pt-4">
                      <Textarea
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="أضف ملاحظات خاصة بالطلب (اختياري)..."
                        style={{ borderRadius: '15px' }}
                        rows={3}
                      />
                    </CollapsibleContent>
                  </Collapsible>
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
                    onClick={handleSubmitOrder}
                    disabled={isSubmitting || !selectedAddress}
                    style={{ borderRadius: '20px' }}
                  >
                    {isSubmitting ? 'جاري الإرسال...' : 'تأكيد الطلب'}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
      
      <SupportChat />
    </div>
  );
};

export default Cart;