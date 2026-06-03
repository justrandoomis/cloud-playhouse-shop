import { useState, useEffect } from 'react';
import { Product, ProductVariant, IRAQI_PROVINCES } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Clock, Loader2, Minus, Plus, Package } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useAddresses } from '@/hooks/useAddresses';
import { useToast } from '@/hooks/use-toast';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { createPreorder } from '@/hooks/usePreorders';
import LoginRequiredAlert from './LoginRequiredAlert';

interface Props {
  product: Product | null;
  variant?: ProductVariant | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PreorderSheet = ({ product, variant, open, onOpenChange }: Props) => {
  const { user } = useAuth();
  const { addresses, getDefaultAddress } = useAddresses();
  const { deliveryPrices } = useDeliveryPrices();
  const { toast } = useToast();
  const [showLogin, setShowLogin] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    province: 'بغداد',
    address: '',
    notes: '',
  });

  const unitPrice = variant?.price ?? product?.price ?? 0;

  useEffect(() => {
    if (open && user) {
      const def = getDefaultAddress();
      if (def) {
        setForm({
          name: def.name,
          phone: def.phone,
          province: def.province,
          address: def.fullAddress || def.nearestLandmark || '',
          notes: '',
        });
      }
      setQuantity(1);
    }
  }, [open, addresses.length]);

  if (!product) return null;

  const deliveryPrice = (() => {
    const p = deliveryPrices.find(d => d.province === form.province);
    return p?.price ?? IRAQI_PROVINCES[form.province] ?? 5000;
  })();

  const subtotal = unitPrice * quantity;
  const total = subtotal + deliveryPrice;

  const handleSubmit = async () => {
    if (!user) { setShowLogin(true); return; }
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      toast({ title: 'يرجى إكمال جميع الحقول المطلوبة', variant: 'destructive' });
      return;
    }
    if (!/^07\d{9}$/.test(form.phone.trim())) {
      toast({ title: 'رقم الهاتف غير صالح', description: '07xxxxxxxxx', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await createPreorder({
        productId: product.id,
        variantId: variant?.id || null,
        quantity,
        customerName: form.name.trim(),
        customerPhone: form.phone.trim(),
        customerAddress: form.address.trim(),
        province: form.province,
        notes: form.notes.trim() || undefined,
      });
      toast({
        title: '✅ تم تسجيل طلبك المسبق',
        description: `رقم الطلب: ${res.orderNumber}`,
      });
      onOpenChange(false);
    } catch (e: any) {
      toast({ title: 'تعذر إنشاء الطلب المسبق', description: e.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <LoginRequiredAlert open={showLogin} onOpenChange={setShowLogin} productId={product.id} />
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[92vh] overflow-y-auto rounded-t-3xl p-0">
          <div className="p-5 space-y-4">
            <SheetHeader className="text-right">
              <SheetTitle className="flex items-center gap-2 text-xl">
                <Clock className="text-warning" size={22} />
                طلب مسبق
              </SheetTitle>
              <SheetDescription>
                هذا المنتج نفد من المخزون مؤقتاً — يمكنك حجزه مسبقاً وسنتواصل معك فور توفره.
              </SheetDescription>
            </SheetHeader>

            {/* Product summary */}
            <div className="flex gap-3 p-3 bg-secondary/40 rounded-2xl">
              <img
                src={variant?.image || product.image || '/logo.png'}
                alt={product.name}
                className="w-20 h-20 rounded-xl object-cover"
              />
              <div className="flex-1 min-w-0">
                <h3 className="font-bold line-clamp-2">{product.name}</h3>
                {variant && (
                  <p className="text-xs text-muted-foreground mt-1">{variant.name}</p>
                )}
                <p className="text-primary font-bold mt-1">
                  {unitPrice.toLocaleString()} د.ع
                </p>
              </div>
            </div>

            {/* Quantity */}
            <div className="flex items-center justify-between p-3 bg-card border rounded-2xl">
              <span className="text-sm font-medium">عدد القطع</span>
              <div className="flex items-center gap-3">
                <Button size="icon" variant="outline" className="h-9 w-9 rounded-full"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}>
                  <Minus size={16} />
                </Button>
                <span className="text-lg font-bold w-8 text-center">{quantity}</span>
                <Button size="icon" variant="outline" className="h-9 w-9 rounded-full"
                  onClick={() => setQuantity(Math.min(99, quantity + 1))}>
                  <Plus size={16} />
                </Button>
              </div>
            </div>

            {/* Customer info */}
            <div className="space-y-3">
              <div>
                <Label>الاسم الكامل</Label>
                <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="mt-1" style={{ borderRadius: 12 }} />
              </div>
              <div>
                <Label>رقم الهاتف</Label>
                <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} dir="ltr" placeholder="07xxxxxxxxx" className="mt-1" style={{ borderRadius: 12 }} />
              </div>
              <div>
                <Label>المحافظة</Label>
                <Select value={form.province} onValueChange={v => setForm({ ...form, province: v })}>
                  <SelectTrigger className="mt-1" style={{ borderRadius: 12 }}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(IRAQI_PROVINCES).map(p => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>العنوان التفصيلي</Label>
                <Textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="mt-1" rows={2} style={{ borderRadius: 12 }} />
              </div>
              <div>
                <Label>ملاحظات (اختياري)</Label>
                <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="mt-1" rows={2} style={{ borderRadius: 12 }} />
              </div>
            </div>

            {/* Totals */}
            <div className="p-4 bg-secondary/40 rounded-2xl space-y-2">
              <div className="flex justify-between text-sm">
                <span>المجموع الفرعي</span>
                <span className="font-medium">{subtotal.toLocaleString()} د.ع</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>التوصيل</span>
                <span className="font-medium">{deliveryPrice === 0 ? 'مجاني' : `${deliveryPrice.toLocaleString()} د.ع`}</span>
              </div>
              <div className="h-px bg-border my-1" />
              <div className="flex justify-between text-base font-bold">
                <span>الإجمالي</span>
                <span className="text-primary">{total.toLocaleString()} د.ع</span>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full gap-2"
              style={{ borderRadius: 16 }}
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="animate-spin" size={18} /> : <Package size={18} />}
              تأكيد الطلب المسبق
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default PreorderSheet;
