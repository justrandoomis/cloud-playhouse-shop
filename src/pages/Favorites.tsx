import { Link, useNavigate } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import { useFavorites } from '@/hooks/useFavorites';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';

export default function Favorites() {
  const { favorites } = useFavorites();
  const { products, productsLoading, productsError, refetchProducts } = useStore();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const saved = products.filter(p => favorites.includes(p.id));

  return (
    <div className="relative min-h-screen">
      <CloudBackground />
      <Header />
      <main className="relative z-10 mx-auto max-w-[1280px] px-4 py-8 lg:px-8">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
          <ArrowRight size={20} className="ltr:rotate-180" /> {t('backToHome')}
        </Link>
        <h1 className="mb-8 flex items-center gap-3 text-2xl font-bold">
          <Heart className="text-primary" />{t('favoritesPage')} {!productsLoading && !productsError && '(' + saved.length + ')'}
        </h1>
        {productsLoading ? <p role="status">{t('loading')}</p> : productsError ? (
          <div role="alert">
            {t('loadFailed')} <button className="text-primary underline" onClick={refetchProducts}>{t('retry')}</button>
          </div>
        ) : !saved.length ? (
          <div className="rounded-3xl border bg-card py-12 text-center">
            <Heart size={48} className="mx-auto mb-4 text-muted-foreground" />
            <p className="mb-5 text-lg">{t('noFavorites')}</p>
            <Link to="/" className="inline-block rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground">{t('browseProducts')}</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {saved.map(item => (
              <ProductCard key={item.id} product={item}
                onViewDetails={() => navigate('/?product=' + encodeURIComponent(item.id), { state: { fromCatalog: true } })} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
