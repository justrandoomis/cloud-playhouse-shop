import { useState, lazy, Suspense, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Cloud, Play } from 'lucide-react';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import ProductCardSkeleton from '@/components/ProductCardSkeleton';
import CategoryFilter from '@/components/CategoryFilter';
import BannerCarousel from '@/components/BannerCarousel';
import LCPPreloader from '@/components/LCPPreloader';
import InstallBanner from '@/components/InstallBanner';
import DealsSection from '@/components/DealsSection';
import NotificationPermissionCard from '@/components/NotificationPermissionCard';
import { useProducts } from '@/hooks/useProducts';
import { Product } from '@/types';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';

// Lazy load heavy components
const ProductSheet = lazy(() => import('@/components/ProductSheet'));
const SupportChat = lazy(() => import('@/components/SupportChat'));
const SpecialOrderButton = lazy(() => import('@/components/SpecialOrderButton'));

const Index = () => {
  const { products, loading: productsLoading } = useProducts();
  const { searchQuery, setSearchQuery } = useStore();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  
  // Simple fade-in states
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setShowContent(true));
  }, []);

  const filteredProducts = products.filter((product) => {
    // Handle special deal filters
    if (selectedCategory === 'super_deals_filter') {
      return (product as any).dealType === 'super_deals';
    }
    if (selectedCategory === 'choice_filter') {
      return (product as any).dealType === 'choice';
    }
    const matchesCategory = !selectedCategory || product.category === selectedCategory;
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Handle product from URL query params
  useEffect(() => {
    const productId = searchParams.get('product');
    if (productId && products.length > 0 && !productsLoading) {
      const product = products.find(p => p.id === productId);
      if (product) {
        setSelectedProduct(product);
        setIsSheetOpen(true);
      }
    }
  }, [searchParams, products, productsLoading]);

  const handleViewDetails = (product: Product) => {
    setSelectedProduct(product);
    setIsSheetOpen(true);
    // Update URL to include product ID
    setSearchParams({ product: product.id });
  };

  const handleCloseSheet = () => {
    setIsSheetOpen(false);
    // Remove product from URL
    setSearchParams({});
    // Clear search query when closing
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen relative">
      <LCPPreloader />
      
      <CloudBackground />
      
      <div 
        className="transition-opacity duration-300"
        style={{ opacity: showContent ? 1 : 0 }}
      >
        <Header />
      </div>

      <main className="relative z-10 container mx-auto px-4 py-8">
        <section 
          className="text-center mb-12 transition-all duration-500"
          style={{ 
            opacity: showContent ? 1 : 0,
            transform: showContent ? 'translateY(0)' : 'translateY(-20px)',
          }}
        >
          <div className="inline-flex items-center gap-3 mb-4">
            <h1 className="text-4xl sm:text-5xl font-bold text-foreground">
              Cute <span className="text-primary">Smile</span>
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-md mx-auto">
            اكتشف عالماً من المرح والإبداع مع أفضل الألعاب والدمى للأطفال
          </p>
        </section>

        <BannerCarousel />

        <CategoryFilter selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />

        <DealsSection 
          products={products} 
          onSelectCategory={setSelectedCategory}
          onViewDetails={handleViewDetails}
        />

        <section>
          <div className="flex items-center gap-2 mb-6">
            <Cloud size={24} className="text-primary fill-primary/20" />
            <h2 className="text-xl font-bold text-foreground">{selectedCategory || t('allProducts')}</h2>
            <span className="text-muted-foreground text-sm">({filteredProducts.length} {t('products')})</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
            {productsLoading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <ProductCardSkeleton key={i} delay={i * 50} />
              ))
            ) : (
              filteredProducts.map((product) => (
                <div key={product.id} className="product-grid-item">
                  <ProductCard product={product} onViewDetails={handleViewDetails} />
                </div>
              ))
            )}
          </div>

          {!productsLoading && filteredProducts.length === 0 && (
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

      {/* Reels FAB - above support chat */}
      <button
        onClick={() => navigate('/reels')}
        className="fixed bottom-24 left-6 z-40 flex items-center justify-center bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg hover:scale-105 transition-transform duration-200"
        style={{
          width: 52,
          height: 44,
          borderRadius: '60% 50% 60% 50% / 50% 60% 40% 50%',
          boxShadow: '0 8px 30px -10px hsl(var(--primary) / 0.5)',
        }}
        aria-label="ريلز"
      >
        <Play size={20} fill="currentColor" />
      </button>

      <InstallBanner />
      <NotificationPermissionCard />
    </div>
  );
};

export default Index;
