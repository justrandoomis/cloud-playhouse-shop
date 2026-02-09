import { useState, lazy, Suspense, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Cloud } from 'lucide-react';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import ProductCardSkeleton from '@/components/ProductCardSkeleton';
import CategoryFilter from '@/components/CategoryFilter';
import BannerCarousel from '@/components/BannerCarousel';
import LCPPreloader from '@/components/LCPPreloader';
import InstallBanner from '@/components/InstallBanner';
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
  
  // Progressive loading states
  const [showHeader, setShowHeader] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [showProducts, setShowProducts] = useState(false);
  const [visibleProducts, setVisibleProducts] = useState(0);

  // Progressive reveal effect
  useEffect(() => {
    // Show header immediately
    setShowHeader(true);
    
    // Show banner after 100ms
    const bannerTimer = setTimeout(() => setShowBanner(true), 100);
    
    // Show categories after 200ms
    const categoriesTimer = setTimeout(() => setShowCategories(true), 200);
    
    // Show products container after 300ms
    const productsTimer = setTimeout(() => setShowProducts(true), 300);
    
    return () => {
      clearTimeout(bannerTimer);
      clearTimeout(categoriesTimer);
      clearTimeout(productsTimer);
    };
  }, []);

  // Staggered product reveal
  useEffect(() => {
    if (showProducts && !productsLoading && products.length > 0) {
      // Reveal products in batches of 4
      const batchSize = 4;
      const totalProducts = filteredProducts.length;
      
      let currentBatch = 0;
      const revealInterval = setInterval(() => {
        currentBatch += batchSize;
        setVisibleProducts(Math.min(currentBatch, totalProducts));
        
        if (currentBatch >= totalProducts) {
          clearInterval(revealInterval);
        }
      }, 100);
      
      return () => clearInterval(revealInterval);
    }
  }, [showProducts, productsLoading, products.length]);

  const filteredProducts = products.filter((product) => {
    const matchesCategory = !selectedCategory || product.category === selectedCategory;
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Reset visible products when filter changes
  useEffect(() => {
    if (!productsLoading) {
      setVisibleProducts(0);
      const timer = setTimeout(() => {
        setVisibleProducts(filteredProducts.length);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [selectedCategory, searchQuery]);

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
      
      {/* Background loads first */}
      <CloudBackground />
      
      {/* Header with fade-in */}
      <div 
        className="transition-opacity duration-300"
        style={{ opacity: showHeader ? 1 : 0 }}
      >
        <Header />
      </div>

      <main className="relative z-10 container mx-auto px-4 py-8">
        {/* Hero section - appears with header */}
        <section 
          className="text-center mb-12 transition-all duration-500"
          style={{ 
            opacity: showHeader ? 1 : 0,
            transform: showHeader ? 'translateY(0)' : 'translateY(-20px)',
          }}
        >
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

        {/* Banner Carousel - appears second */}
        <div 
          className="transition-all duration-500"
          style={{ 
            opacity: showBanner ? 1 : 0,
            transform: showBanner ? 'translateY(0)' : 'translateY(20px)',
          }}
        >
          <BannerCarousel />
        </div>

        {/* Categories - appears third */}
        <div 
          className="transition-all duration-500"
          style={{ 
            opacity: showCategories ? 1 : 0,
            transform: showCategories ? 'translateY(0)' : 'translateY(20px)',
          }}
        >
          <CategoryFilter selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />
        </div>

        {/* Products section - appears fourth */}
        <section
          className="transition-all duration-500"
          style={{ 
            opacity: showProducts ? 1 : 0,
            transform: showProducts ? 'translateY(0)' : 'translateY(20px)',
          }}
        >
          <div className="flex items-center gap-2 mb-6">
            <Cloud size={24} className="text-primary fill-primary/20" />
            <h2 className="text-xl font-bold text-foreground">{selectedCategory || t('allProducts')}</h2>
            <span className="text-muted-foreground text-sm">({filteredProducts.length} {t('products')})</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
            {productsLoading ? (
              // Show skeletons while loading
              Array.from({ length: 10 }).map((_, i) => (
                <ProductCardSkeleton key={i} delay={i * 50} />
              ))
            ) : (
              // Show products with staggered animation
              filteredProducts.map((product, index) => (
                <div 
                  key={product.id} 
                  className="product-grid-item transition-all duration-300"
                  style={{
                    opacity: index < visibleProducts ? 1 : 0,
                    transform: index < visibleProducts ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)',
                  }}
                >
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
      <InstallBanner />
    </div>
  );
};

export default Index;
