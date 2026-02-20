import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Flame, Star } from 'lucide-react';
import { Product } from '@/types';
import { useLanguage } from '@/context/LanguageContext';

interface DealsSectionProps {
  products: Product[];
  onSelectCategory: (category: string | null) => void;
  onViewDetails: (product: Product) => void;
}

const ROTATE_INTERVAL = 10000;

const ProductMiniCard = ({ product, onClick }: { product: Product; onClick: () => void }) => {
  const { language } = useLanguage();
  
  const name = language === 'ku' ? (product.nameKu || product.name) 
    : language === 'en' ? (product.nameEn || product.name) 
    : product.name;

  // Calculate discount percentage (cost vs price for display purposes)
  const hasDiscount = product.cost > 0 && product.price < product.cost;
  const discountPercent = hasDiscount ? Math.round(((product.cost - product.price) / product.cost) * 100) : 0;

  return (
    <div 
      className="cursor-pointer group transition-transform duration-200 hover:scale-[1.02]"
      onClick={onClick}
    >
      <div className="aspect-square overflow-hidden rounded-xl bg-muted relative">
        <img 
          src={product.image} 
          alt={name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {discountPercent > 0 && (
          <span className="absolute top-1.5 left-1.5 bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-lg">
            -{discountPercent}%
          </span>
        )}
      </div>
      <div className="mt-1.5 px-0.5">
        <p className="text-xs font-medium text-foreground truncate">{name}</p>
        <p className="text-xs font-bold text-primary">{product.price.toLocaleString()} <span className="text-[10px] text-muted-foreground">د.ع</span></p>
      </div>
    </div>
  );
};

const DealsSection = ({ products, onSelectCategory, onViewDetails }: DealsSectionProps) => {
  const { t } = useLanguage();
  
  const superDealsProducts = products.filter(p => (p as any).dealType === 'super_deals');
  const choiceProducts = products.filter(p => (p as any).dealType === 'choice');

  const [superIndex, setSuperIndex] = useState(0);
  const [choiceIndex, setChoiceIndex] = useState(0);

  // Rotate super deals
  useEffect(() => {
    if (superDealsProducts.length <= 2) return;
    const timer = setInterval(() => {
      setSuperIndex(prev => {
        const next = prev + 2;
        return next >= superDealsProducts.length ? 0 : next;
      });
    }, ROTATE_INTERVAL);
    return () => clearInterval(timer);
  }, [superDealsProducts.length]);

  // Rotate choice
  useEffect(() => {
    if (choiceProducts.length <= 2) return;
    const timer = setInterval(() => {
      setChoiceIndex(prev => {
        const next = prev + 2;
        return next >= choiceProducts.length ? 0 : next;
      });
    }, ROTATE_INTERVAL);
    return () => clearInterval(timer);
  }, [choiceProducts.length]);

  if (superDealsProducts.length === 0 && choiceProducts.length === 0) return null;

  const visibleSuper = superDealsProducts.slice(superIndex, superIndex + 2).length >= 2 
    ? superDealsProducts.slice(superIndex, superIndex + 2)
    : superDealsProducts.slice(0, 2);
    
  const visibleChoice = choiceProducts.slice(choiceIndex, choiceIndex + 2).length >= 2
    ? choiceProducts.slice(choiceIndex, choiceIndex + 2) 
    : choiceProducts.slice(0, 2);

  return (
    <section className="mb-8">
      <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
        <Flame size={22} className="text-destructive" />
        العروض
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {/* Super Deals - Right */}
        {superDealsProducts.length > 0 && (
          <div className="bg-gradient-to-b from-destructive/10 to-background border border-destructive/20 rounded-2xl p-3">
            <button
              onClick={() => onSelectCategory('super_deals_filter')}
              className="flex items-center gap-1.5 mb-3 hover:opacity-80 transition-opacity"
            >
              <Flame size={16} className="text-destructive" />
              <span className="text-sm font-bold text-destructive">Super Deals</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              {visibleSuper.map(product => (
                <ProductMiniCard 
                  key={product.id} 
                  product={product} 
                  onClick={() => onViewDetails(product)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Choice - Left */}
        {choiceProducts.length > 0 && (
          <div className="bg-gradient-to-b from-primary/10 to-background border border-primary/20 rounded-2xl p-3">
            <button
              onClick={() => onSelectCategory('choice_filter')}
              className="flex items-center gap-1.5 mb-3 hover:opacity-80 transition-opacity"
            >
              <Star size={16} className="text-primary fill-primary/30" />
              <span className="text-sm font-bold text-primary">Choice</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              {visibleChoice.map(product => (
                <ProductMiniCard 
                  key={product.id} 
                  product={product} 
                  onClick={() => onViewDetails(product)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default DealsSection;
