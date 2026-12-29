import { useMemo, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { imageFallback } from '@/lib/imageOptimization';
import { Package2 } from 'lucide-react';
import { Bundle, Product } from '@/types';
import { useBundles } from '@/hooks/useBundles';
import LoginRequiredAlert from '@/components/LoginRequiredAlert';
import BundleSheet from '@/components/BundleSheet';

interface BundlesSectionProps {
  products: Product[];
}

const BundleCard = ({
  bundle,
  products,
  onOpen,
}: {
  bundle: Bundle;
  products: Product[];
  onOpen: () => void;
}) => {
  const { t } = useLanguage();
  const items = bundle.productIds
    .map(id => products.find(p => p.id === id))
    .filter(Boolean) as Product[];

  const originalTotal = items.reduce((s, p) => s + (p.price || 0), 0);
  const savings = Math.max(0, originalTotal - bundle.bundlePrice);
  const savingsPct = originalTotal > 0 ? Math.round((savings / originalTotal) * 100) : 0;

  // Out of stock if any product missing, or any has stock=0
  const anyMissing = items.length < bundle.productIds.length || items.length < 2;
  const anyOut = items.some(p => typeof p.stock === 'number' && p.stock <= 0);
  const isOutOfStock = anyMissing || anyOut;

  return (
    <div className="snap-start shrink-0 w-[160px] sm:w-[170px]">
      <button
        type="button"
        onClick={onOpen}
        className="w-full text-right group"
      >
        <div className="aspect-square overflow-hidden rounded-2xl bg-muted relative border-2 border-primary/20 group-hover:border-primary/50 transition-all shadow-md">
          <img
            src={bundle.imageUrl || '/logo.png'}
            alt={bundle.title}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${isOutOfStock ? 'grayscale opacity-60' : ''}`}
            loading="lazy"
            onError={e => imageFallback(e.currentTarget)}
          />
          <div className="absolute top-1.5 right-1.5 bg-primary/90 backdrop-blur text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
            <Package2 size={10} />
            {bundle.productIds.length}
          </div>
          {!isOutOfStock && savingsPct > 0 && (
            <div className="absolute top-1.5 left-1.5 bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
              -{savingsPct}%
            </div>
          )}
          {isOutOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="bg-destructive text-destructive-foreground text-[10px] font-bold px-3 py-1 rounded-full">
                {t('outOfStock')}
              </span>
            </div>
          )}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2">
            <p className="text-white text-xs font-semibold truncate">{bundle.title}</p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-white font-bold text-sm">{bundle.bundlePrice.toLocaleString()}</span>
              <span className="text-white/70 text-[9px]">{t('currency')}</span>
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
  const { t } = useLanguage();
  const { bundles, loading } = useBundles(false);
  const [selectedBundle, setSelectedBundle] = useState<Bundle | null>(null);
  const [showLogin, setShowLogin] = useState(false);

  const visible = useMemo(
    () => bundles.filter(b => b.productIds.some(id => products.find(p => p.id === id))),
    [bundles, products]
  );

  if (loading || visible.length === 0) return null;

  return (
    <>
      <section className="mb-6">
        <div className="flex items-center gap-2 mb-3 px-1">
          <Package2 size={20} className="text-primary" />
          <h2 className="text-lg font-bold text-foreground">{t('bundleList')}</h2>
          <span className="text-xs text-muted-foreground">({visible.length})</span>
        </div>
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-2 px-2 scrollbar-hide">
          {visible.map(b => (
            <BundleCard
              key={b.id}
              bundle={b}
              products={products}
              onOpen={() => setSelectedBundle(b)}
            />
          ))}
        </div>
      </section>

      <BundleSheet
        bundle={selectedBundle}
        products={products}
        isOpen={!!selectedBundle}
        onClose={() => setSelectedBundle(null)}
      />

      <LoginRequiredAlert open={showLogin} onOpenChange={setShowLogin} productId="" />
    </>
  );
};

export default BundlesSection;
