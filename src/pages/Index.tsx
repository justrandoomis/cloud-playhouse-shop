import { useState, lazy, Suspense } from 'react';
import { Cloud } from 'lucide-react';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import CategoryFilter from '@/components/CategoryFilter';
import BannerCarousel from '@/components/BannerCarousel';
import LCPPreloader from '@/components/LCPPreloader';
import { useProducts } from '@/hooks/useProducts';
import { Product } from '@/types';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';

// Lazy load heavy components
const ProductSheet = lazy(() => import('@/components/ProductSheet'));
const SupportChat = lazy(() => import('@/components/SupportChat'));
const SpecialOrderButton = lazy(() => import('@/components/SpecialOrderButton'));

const Index = () => {
  const { products } = useProducts();
  const { searchQuery } = useStore();
  const { t } = useLanguage();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredProducts = products.filter((product) => {
    const matchesCategory = !selectedCategory || product.category === selectedCategory;
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleViewDetails = (product: Product) => {
    setSelectedProduct(product);
    setIsSheetOpen(true);
  };

  const handleCloseSheet = () => {
    setIsSheetOpen(false);
    // Don't clear selectedProduct - let the animation complete naturally
  };

  return (
    <div className="min-h-screen relative">
      <LCPPreloader />
      <CloudBackground />
      <Header />

      <main className="relative z-10 container mx-auto px-4 py-8">
        <section className="text-center mb-12">
          <div className="inline-flex items-center gap-3 mb-4">
            <Cloud size={48} className="text-primary fill-primary/30 animate-float" />
            <h1 className="text-4xl sm:text-5xl font-bold text-foreground">
              Cute <span className="text-primary">Smile</span>
            </h1>
            <Cloud size={48} className="text-primary fill-primary/30 animate-float-slow" />
          </div>
          <p className="text-lg text-muted-foreground max-w-md mx-auto">
            اكتشف عالماً من المرح والإبداع مع أفضل الألعاب والدمى للأطفال
          </p>
        </section>

        {/* Banner Carousel */}
        <BannerCarousel />

        <CategoryFilter selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />

        <section>
          <div className="flex items-center gap-2 mb-6">
            <Cloud size={24} className="text-primary fill-primary/20" />
            <h2 className="text-xl font-bold text-foreground">{selectedCategory || t('allProducts')}</h2>
            <span className="text-muted-foreground text-sm">({filteredProducts.length} {t('products')})</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
            {filteredProducts.map((product) => (
              <div key={product.id} className="product-grid-item">
                <ProductCard product={product} onViewDetails={handleViewDetails} />
              </div>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-12">
              <Cloud size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">{t('noProducts')}</p>
            </div>
          )}
        </section>
      </main>

      <Suspense fallback={null}>
        <ProductSheet product={selectedProduct} isOpen={isSheetOpen} onClose={handleCloseSheet} />
        <SupportChat />
        <SpecialOrderButton />
      </Suspense>
    </div>
  );
};

export default Index;