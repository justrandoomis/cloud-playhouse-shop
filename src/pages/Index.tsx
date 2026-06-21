import { useState, lazy, Suspense, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Cloud } from 'lucide-react';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import ProductCardSkeleton from '@/components/ProductCardSkeleton';
import CategoryFilter from '@/components/CategoryFilter';
import BannerCarousel from '@/components/BannerCarousel';
import LCPPreloader from '@/components/LCPPreloader';
import InstallBanner from '@/components/InstallBanner';
import NotificationPermissionCard from '@/components/NotificationPermissionCard';
import { useProducts } from '@/hooks/useProducts';
import { Product } from '@/types';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';

// Lazy load heavy components (below the fold)
const ProductSheet = lazy(() => import('@/components/ProductSheet'));
const DealsSection = lazy(() => import('@/components/DealsSection'));
const BundlesSection = lazy(() => import('@/components/BundlesSection'));

const INITIAL_VISIBLE = 24;
const LOAD_MORE_STEP = 12;

const Index = () => {
  const { products, loading: productsLoading } = useProducts();
  const { searchQuery, setSearchQuery } = useStore();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const sentinelRef = useRef<HTMLDivElement>(null);
  
  // Simple fade-in states
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setShowContent(true));
  }, []);

  const filteredProducts = useMemo(() => products.filter((product) => {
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
  }), [products, selectedCategory, searchQuery]);

  // Reset visible count when filter/search changes
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [selectedCategory, searchQuery]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );
  const hasMore = visibleCount < filteredProducts.length;

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    if (!hasMore) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + LOAD_MORE_STEP, filteredProducts.length));
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, filteredProducts.length]);

  // Handle product from URL query params or pending product after login
  useEffect(() => {
    const productId = searchParams.get('product');
    const pendingProductId = localStorage.getItem('pending_product_id');
    const targetProductId = productId || pendingProductId;
    
    if (targetProductId && products.length > 0 && !productsLoading) {
      const product = products.find(p => p.id === targetProductId);
      if (product) {
        setSelectedProduct(product);
        setIsSheetOpen(true);
      }
      if (pendingProductId) {
        localStorage.removeItem('pending_product_id');
      }
    }
  }, [searchParams, products, productsLoading]);

  const handleViewDetails = (product: Product) => {
    setSelectedProduct(product);
    setIsSheetOpen(true);
    setSearchParams({ product: product.id });
  };

  const handleCloseSheet = () => {
    setIsSheetOpen(false);
    setSearchParams({});
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen relative pb-20 md:pb-0">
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

        <Suspense fallback={<div className="h-24" />}>
          <DealsSection 
            products={products} 
            onSelectCategory={setSelectedCategory}
            onViewDetails={handleViewDetails}
          />
        </Suspense>

        <Suspense fallback={<div className="h-24" />}>
          <BundlesSection products={products} />
        </Suspense>

        <section style={{ minHeight: productsLoading ? '60vh' : undefined }}>
          <div className="flex items-center gap-2 mb-6">
            <Cloud size={24} className="text-primary fill-primary/20" />
            <h2 className="text-xl font-bold text-foreground">{selectedCategory || t('allProducts')}</h2>
            <span className="text-muted-foreground text-sm">({filteredProducts.length} {t('products')})</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
            {productsLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))
            ) : (
              <>
                {visibleProducts.map((product) => (
                  <div key={product.id} className="product-grid-item">
                    <ProductCard product={product} onViewDetails={handleViewDetails} />
                  </div>
                ))}
                {hasMore && Array.from({ length: 4 }).map((_, i) => (
                  <ProductCardSkeleton key={`more-${i}`} />
                ))}
              </>
            )}
          </div>

          {/* Infinite-scroll sentinel */}
          {!productsLoading && hasMore && (
            <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />
          )}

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
      </Suspense>

      <InstallBanner />
      <NotificationPermissionCard />
    </div>
  );
};

export default Index;
