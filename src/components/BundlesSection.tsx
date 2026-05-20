import { useMemo, useState } from 'react';
import { Package2, ShoppingBag } from 'lucide-react';
import { Bundle, Product } from '@/types';
import { useBundles } from '@/hooks/useBundles';
import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/context/StoreContext';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/LanguageContext';
import LoginRequiredAlert from '@/components/LoginRequiredAlert';

interface BundlesSectionProps {
  products: Product[];
}

const BundleCard = ({ bundle, products, onAdd }: { bundle: Bundle; products: Product[]; onAdd: () => void }) => {
  const items = bundle.productIds
    .map(id => products.find(p => p.id === id))
    .filter(Boolean) as Product[];

  const originalTotal = items.reduce((s, p) => s + (p.price || 0), 0);
  const savings = Math.max(0, originalTotal - bundle.bundlePrice);
  const savingsPct = originalTotal > 0 ? Math.round((savings / originalTotal) * 100) : 0;
  const disabled = items.length < 2;

  return (
    <div className="snap-start shrink-0 w-[160px] sm:w-[170px]">
      <button
        type="button"
        onClick={onAdd}
        disabled={disabled}
        className="w-full text-right group disabled:opacity-50"
      >
        <div className="aspect-square overflow-hidden rounded-2xl bg-muted relative border-2 border-primary/20 group-hover:border-primary/50 transition-all shadow-md">
          <img
            src={bundle.imageUrl || '/logo.png'}
            alt={bundle.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo.png'; }}
          />
          <div className="absolute top-1.5 right-1.5 bg-primary/90 backdrop-blur text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
            <Package2 size={10} />
            {bundle.productIds.length}
          </div>
          {savingsPct > 0 && (
            <div className="absolute top-1.5 left-1.5 bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
              -{savingsPct}%
            </div>
          )}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2">
            <p className="text-white text-xs font-semibold truncate">{bundle.title}</p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-white font-bold text-sm">{bundle.bundlePrice.toLocaleString()}</span>
              <span className="text-white/70 text-[9px]">د.ع</span>
              {savings > 0 && (
                <span className="text-white/60 text-[10px] line-through">{originalTotal.toLocaleString()}</span>
              )}
            </div>
          </div>
        </div>
      </button>
    </div>
  );
};

const BundlesSection = ({ products }: BundlesSectionProps) => {
  const { bundles, loading } = useBundles(false);
  const { addToCart, setIsCartOpen } = useStore();
  const { user } = useAuth();
  const { toast } = useToast();
  const [showLogin, setShowLogin] = useState(false);

  const visible = useMemo(
    () => bundles.filter(b => b.productIds.some(id => products.find(p => p.id === id))),
    [bundles, products]
  );

  if (loading || visible.length === 0) return null;

  const handleAdd = (bundle: Bundle) => {
    if (!user) { setShowLogin(true); return; }
    const items = bundle.productIds
      .map(id => products.find(p => p.id === id))
      .filter(Boolean) as Product[];
    if (items.length < 2) {
      toast({ title: 'هذا البندل غير متوفر', variant: 'destructive' });
      return;
    }

    // Distribute bundle price proportionally based on original prices
    const originalTotal = items.reduce((s, p) => s + (p.price || 1), 0);
    let allocated = 0;
    items.forEach((p, idx) => {
      let share: number;
      if (idx === items.length - 1) {
        share = bundle.bundlePrice - allocated; // last gets remainder
      } else {
        share = Math.round(bundle.bundlePrice * ((p.price || 1) / originalTotal));
        allocated += share;
      }
      const clonedProduct: Product = { ...p, price: share };
      // @ts-expect-error -- extending CartItem via addToCart wrapper below
      addToCart(clonedProduct, undefined, bundle.id, bundle.title);
    });

    if (navigator.vibrate) navigator.vibrate(15);
    toast({ title: '🎁 تم إضافة البندل للسلة', description: bundle.title });
    setIsCartOpen?.(true);
  };

  return (
    <>
      <section className="mb-6">
        <div className="flex items-center gap-2 mb-3 px-1">
          <Package2 size={20} className="text-primary" />
          <h2 className="text-lg font-bold text-foreground">بندلات</h2>
          <span className="text-xs text-muted-foreground">({visible.length})</span>
        </div>
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-2 px-2 scrollbar-hide">
          {visible.map(b => (
            <BundleCard key={b.id} bundle={b} products={products} onAdd={() => handleAdd(b)} />
          ))}
        </div>
      </section>
      <LoginRequiredAlert open={showLogin} onOpenChange={setShowLogin} />
    </>
  );
};

export default BundlesSection;
