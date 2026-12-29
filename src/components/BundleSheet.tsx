import { useMemo, useState } from 'react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Package2, Minus, Plus, ShoppingCart, AlertCircle, Check } from 'lucide-react';
import { Bundle, Product } from '@/types';
import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/hooks/useAuth';
import { imageFallback } from '@/lib/imageOptimization';
import { useToast } from '@/hooks/use-toast';
import LoginRequiredAlert from './LoginRequiredAlert';

interface BundleSheetProps {
  bundle: Bundle | null;
  products: Product[];
  isOpen: boolean;
  onClose: () => void;
}

const BundleSheet = ({ bundle, products, isOpen, onClose }: BundleSheetProps) => {
  const { cart, addBundleToCart } = useStore();
  const { user } = useAuth();
  const { toast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [showLogin, setShowLogin] = useState(false);

  const items = useMemo(() => {
    if (!bundle) return [];
    return bundle.productIds.map(id => products.find(p => p.id === id) || null);
  }, [bundle, products]);

  const validItems = items.filter(Boolean) as Product[];
  const originalTotal = validItems.reduce((s, p) => s + (p.price || 0), 0);
  const bundlePrice = bundle?.bundlePrice || 0;
  const savings = Math.max(0, originalTotal - bundlePrice);
  const savingsPct = originalTotal > 0 ? Math.round((savings / originalTotal) * 100) : 0;

  // Stock checks
  const anyMissing = items.some(p => !p) || validItems.length < 2;
  const availableStock = (product: Product) => product.stock - cart.reduce((sum, item) =>
    item.product.id === product.id && !item.selectedVariant ? sum + item.quantity : sum, 0);
  const minStock = validItems.length
    ? Math.min(...validItems.map(availableStock))
    : 0;
  const isOutOfStock = anyMissing || minStock <= 0;
  const maxQty = Math.max(1, minStock);
  const exceedsStock = quantity > minStock;
  const canAdd = !isOutOfStock && !exceedsStock;

  const handleClose = () => {
    setQuantity(1);
    onClose();
  };

  const handleAdd = () => {
    if (!bundle) return;
    if (!user) { setShowLogin(true); return; }
    if (!canAdd) return;

    for (let i = 0; i < quantity; i++) {
      addBundleToCart(bundle, validItems);
    }

    if (navigator.vibrate) navigator.vibrate(20);
    toast({
      title: '🎁 تم إضافة البندل للسلة',
      description: `${bundle.title} × ${quantity}`,
    });
    handleClose();
  };

  if (!bundle) return null;

  return (
    <>
      <Sheet open={isOpen} onOpenChange={(o) => !o && handleClose()}>
        <SheetContent
          side="bottom"
          className="h-[92vh] p-0 rounded-t-3xl border-t-2 border-primary/30 overflow-hidden flex flex-col"
        >
          <SheetTitle className="sr-only">{bundle.title}</SheetTitle>

          {/* Drag handle */}
          <div className="flex justify-center pt-2 pb-1 shrink-0">
            <div className="w-12 h-1.5 rounded-full bg-muted-foreground/30" />
          </div>

          <div className="overflow-y-auto flex-1 pb-32">
            {/* Hero image */}
            <div className="relative mx-4 mt-2 aspect-square max-h-[42vh] rounded-2xl overflow-hidden bg-muted border-2 border-primary/20">
              <img
                src={bundle.imageUrl || '/logo.png'}
                alt={bundle.title}
                className="w-full h-full object-cover"
                onError={event => imageFallback(event.currentTarget)}
              />
              <div className="absolute top-3 right-3 bg-primary/95 backdrop-blur text-primary-foreground text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5">
                <Package2 size={14} />
                بندل · {bundle.productIds.length} منتجات
              </div>
              {savingsPct > 0 && (
                <div className="absolute top-3 left-3 bg-destructive text-destructive-foreground text-xs font-bold px-3 py-1 rounded-full">
                  وفّر {savingsPct}%
                </div>
              )}
            </div>

            {/* Title + price */}
            <div className="px-4 pt-4">
              <h2 className="text-xl font-bold text-foreground">{bundle.title}</h2>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-extrabold text-primary">
                  {bundlePrice.toLocaleString()}
                </span>
                <span className="text-sm text-muted-foreground">د.ع</span>
                {savings > 0 && (
                  <span className="text-sm text-muted-foreground line-through">
                    {originalTotal.toLocaleString()}
                  </span>
                )}
                {savings > 0 && (
                  <span className="text-xs font-semibold text-emerald-500">
                    توفير {savings.toLocaleString()} د.ع
                  </span>
                )}
              </div>
            </div>

            {/* Bundle contents */}
            <div className="px-4 mt-5">
              <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-1.5">
                <Package2 size={16} className="text-primary" />
                محتويات البندل
              </h3>
              <div className="space-y-2">
                {items.map((p, idx) => {
                  if (!p) {
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-destructive/30 bg-destructive/5 opacity-70"
                      >
                        <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center">
                          <AlertCircle size={20} className="text-destructive" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-destructive">منتج غير متوفر</p>
                          <p className="text-xs text-muted-foreground">تمت إزالته من المتجر</p>
                        </div>
                      </div>
                    );
                  }
                  const stock = Math.max(0, availableStock(p));
                  const out = stock !== null && stock <= 0;
                  const low = stock !== null && stock > 0 && stock < quantity;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border bg-card transition-all ${
                        out ? 'opacity-50 border-destructive/40' : 'border-border'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted shrink-0">
                        <img
                          src={p.image || '/logo.png'}
                          alt={p.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={event => imageFallback(event.currentTarget)}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {(p.price || 0).toLocaleString()} د.ع
                        </p>
                        {out ? (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-destructive bg-destructive/10 px-2 py-0.5 rounded-full">
                            <AlertCircle size={10} /> نفد المخزون
                          </span>
                        ) : low ? (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                            المتاح: {stock} فقط
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                            <Check size={10} /> متوفر
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quantity selector */}
            {!isOutOfStock && (
              <div className="px-4 mt-5">
                <h3 className="text-sm font-bold text-foreground mb-2">كمية البندل</h3>
                <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50 border border-border">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setQuantity(q => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="w-9 h-9 rounded-full bg-background border border-border flex items-center justify-center disabled:opacity-40 active:scale-95 transition"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="text-lg font-bold text-foreground min-w-[2ch] text-center">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                      disabled={quantity >= maxQty}
                      className="w-9 h-9 rounded-full bg-background border border-border flex items-center justify-center disabled:opacity-40 active:scale-95 transition"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">الإجمالي</p>
                    <p className="text-base font-extrabold text-primary">
                      {(bundlePrice * quantity).toLocaleString()} د.ع
                    </p>
                  </div>
                </div>
                {exceedsStock && (
                  <p className="text-xs text-destructive mt-2 flex items-center gap-1">
                    <AlertCircle size={12} /> الحد الأقصى المتاح {maxQty} بندل
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Sticky CTA */}
          <div className="absolute bottom-0 inset-x-0 p-4 bg-background/95 backdrop-blur border-t border-border">
            <Button
              onClick={handleAdd}
              disabled={!canAdd}
              size="lg"
              className="w-full h-12 text-base font-bold rounded-xl"
            >
              {isOutOfStock ? (
                <>
                  <AlertCircle className="ml-2" size={18} />
                  غير متوفر حالياً
                </>
              ) : (
                <>
                  <ShoppingCart className="ml-2" size={18} />
                  إضافة للسلة · {(bundlePrice * quantity).toLocaleString()} د.ع
                </>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <LoginRequiredAlert open={showLogin} onOpenChange={setShowLogin} productId="" />
    </>
  );
};

export default BundleSheet;
