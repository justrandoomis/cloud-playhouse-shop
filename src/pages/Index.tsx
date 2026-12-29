import { useState, lazy, Suspense, useEffect, useRef, useMemo, useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, ArrowDownUp, RefreshCw, X } from 'lucide-react';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import ProductCardSkeleton from '@/components/ProductCardSkeleton';
import CategoryFilter from '@/components/CategoryFilter';
import BannerCarousel from '@/components/BannerCarousel';
import InstallBanner from '@/components/InstallBanner';
import NotificationPermissionCard from '@/components/NotificationPermissionCard';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { categoryLabel } from '@/lib/categoryLabel';
import { catalogPrice, filterCatalog, type CatalogSort } from '@/lib/catalog';
import type { Product } from '@/types';

const ProductSheet = lazy(() => import('@/components/ProductSheet'));
const DealsSection = lazy(() => import('@/components/DealsSection'));
const BundlesSection = lazy(() => import('@/components/BundlesSection'));

const PAGE_SIZE = 15;
const initialCount = () => window.matchMedia('(max-width: 639px)').matches ? 8 : PAGE_SIZE;
const SORT_OPTIONS: CatalogSort[] = ['newest', 'lowPrice', 'highPrice', 'name'];

export default function Index() {
  const { products, productsLoading, productsError, refetchProducts, searchQuery, setSearchQuery } = useStore();
  const { t, language } = useLanguage();
  const { getProductPromotion } = useSharedPromotions();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const productId = params.get('product');
  const product = products.find(p => p.id === productId);
  const category = params.get('category');
  const [sort, setSort] = useState<CatalogSort>('newest');
  const [limit, setLimit] = useState(initialCount);
  const more = useRef<HTMLButtonElement>(null);
  const filtered = useMemo(() => filterCatalog(products, searchQuery, category, sort, language,
    item => catalogPrice(item, getProductPromotion(item.id, item.category)?.discountPercentage)),
    [products, searchQuery, category, sort, language, getProductPromotion]);
  const hasMore = limit < filtered.length;
  const browsing = !category && !searchQuery.trim();

  useEffect(() => setLimit(initialCount()), [category, searchQuery, sort]);
  useEffect(() => {
    const target = more.current;
    if (!target || !hasMore || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setLimit(n => n + PAGE_SIZE);
    }, { rootMargin: '350px 0px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, limit, productsLoading]);

  const showProduct = useCallback((item: Product) => {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      next.set('product', item.id);
      return next;
    }, { state: { fromCatalog: true } });
  }, [setParams]);

  function closeProduct() {
    if (location.state?.fromCatalog) {
      navigate(-1);
    } else {
      const next = new URLSearchParams(params);
      next.delete('product');
      setParams(next, { replace: true });
    }
  }

  function setCategory(value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set('category', value);
    else next.delete('category');
    setParams(next, { replace: true });
    requestAnimationFrame(() => document.getElementById('catalog')?.scrollIntoView());
  }

  const heading = searchQuery.trim() ? t('results')
    : category === 'super_deals_filter' ? t('deals')
    : category === 'choice_filter' ? t('choice')
    : category ? categoryLabel(category, language) : t('allProducts');

  return (
    <div className="relative min-h-screen">
      <CloudBackground />
      <a href="#catalog" className="sr-only z-50 rounded bg-card p-3 focus:not-sr-only focus:fixed">{t('skipToProducts')}</a>
      <Header />
      <main className="relative z-10 mx-auto max-w-[1280px] px-4 py-3 sm:py-5 lg:px-8 lg:py-6">
        <h1 className="sr-only">Cute Smile</h1>
        <div hidden={!browsing}>
          <BannerCarousel onViewDetails={showProduct} />
        </div>
        <section id="catalog" aria-labelledby="catalog-title" tabIndex={-1}>
          <CategoryFilter selectedCategory={category} onSelectCategory={setCategory} />
          {browsing && <Suspense fallback={null}>
            {products.some(p => p.dealType) && <DealsSection products={products} onSelectCategory={setCategory} onViewDetails={showProduct} />}
            <BundlesSection products={products} />
          </Suspense>}
          {productId && !productsLoading && !productsError && !product && (
            <div role="status" className="my-4 flex items-center justify-between rounded-xl bg-card p-3">
              {t('missingProduct')}
              <button aria-label={t('close')} onClick={closeProduct}><X /></button>
            </div>
          )}
          <div className="mb-3 mt-2 flex flex-wrap items-center justify-between gap-1 sm:mb-4 sm:mt-3">
            <div className="flex items-center gap-2">
              <h2 id="catalog-title" className="text-base font-extrabold min-[365px]:text-lg sm:text-[1.65rem]">{heading}</h2>
              <span role="status" className="rounded-lg bg-secondary px-2 text-sm font-bold text-muted-foreground empty:hidden">
                {!productsLoading && !productsError && filtered.length}
              </span>
            </div>
            <label className="relative flex items-center gap-1 rounded-xl border bg-card px-2 transition-colors hover:border-primary sm:gap-2 sm:px-3">
              <ArrowDownUp size={15} className="text-primary" />
              <select aria-label={t('sort')} value={sort} onChange={e => setSort(e.target.value as CatalogSort)}
                className="h-10 w-[84px] cursor-pointer appearance-none bg-card pe-4 text-xs font-bold sm:w-auto sm:text-sm">
                {SORT_OPTIONS.map(option => <option key={option} value={option}>{t(option)}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute end-2 text-muted-foreground" size={15} aria-hidden />
            </label>
          </div>
          {productsError && !productsLoading && (
            <div className="py-10 text-center" role="alert">
              <p>{t('loadFailed')}</p>
              <button className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground" onClick={refetchProducts}>
                <RefreshCw size={18} />{t('retry')}
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5" aria-busy={productsLoading}>
            {productsLoading && !products.length
              ? Array.from({ length: limit }, (_, i) => <ProductCardSkeleton key={i} />)
              : filtered.slice(0, limit).map(item => <ProductCard key={item.id} product={item} onViewDetails={showProduct} />)}
          </div>
          {hasMore && <button ref={more} className="mx-auto my-6 block rounded-full border bg-card px-6 py-3" onClick={() => setLimit(n => n + PAGE_SIZE)}>{t('showMore')}</button>}
          {!productsLoading && !productsError && !filtered.length && (
            <div className="my-3 rounded-3xl border border-dashed border-input bg-card/50 px-5 py-14 text-center">
              <p className="text-lg font-bold" role="status">{t('noProducts')}</p>
              {!browsing && <button className="mt-3 rounded-full border bg-card px-5 py-2 text-primary" onClick={() => { setSearchQuery(''); setCategory(null); }}>{t('resetFilters')}</button>}
            </div>
          )}
        </section>
        <InstallBanner />
        <NotificationPermissionCard />
      </main>
      {product && <Suspense fallback={null}>
        <ProductSheet key={product.id} product={product} isOpen onClose={closeProduct} />
      </Suspense>}
    </div>
  );
}
