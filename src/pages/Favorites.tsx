import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight, Cloud, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import SupportChat from '@/components/SupportChat';
import ProductSheet from '@/components/ProductSheet';
import { useFavorites } from '@/hooks/useFavorites';
import { useProducts } from '@/hooks/useProducts';
import { useLanguage } from '@/context/LanguageContext';
import { Product } from '@/types';

const Favorites = () => {
  const { favorites, removeFromFavorites } = useFavorites();
  const { products } = useProducts();
  const { t } = useLanguage();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const favoriteProducts = products.filter(p => favorites.includes(p.id));

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 container mx-auto px-4 py-8">
        {/* Back button */}
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowRight size={20} />
          <span>{t('backToHome')}</span>
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <Heart size={36} className="text-destructive fill-destructive/30" />
          <h1 className="text-3xl font-bold text-foreground">{t('favoritesPage')}</h1>
          <span className="text-muted-foreground">({favoriteProducts.length})</span>
        </div>

        {favoriteProducts.length === 0 ? (
          <Card className="text-center py-12" style={{ borderRadius: '25px' }}>
            <CardContent>
              <Heart size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground text-lg mb-4">{t('noFavorites')}</p>
              <Link to="/">
                <Button style={{ borderRadius: '20px' }}>{t('browseProducts')}</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {favoriteProducts.map((product) => (
              <Card 
                key={product.id}
                className="overflow-hidden group cursor-pointer"
                style={{ borderRadius: '20px' }}
                onClick={() => setSelectedProduct(product)}
              >
                <CardContent className="p-0">
                  <div className="relative aspect-square">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromFavorites(product.id);
                      }}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-foreground truncate">{product.name}</h3>
                    <p className="text-sm text-muted-foreground mb-2">{product.category}</p>
                    <p className="text-primary font-bold">{product.price.toLocaleString()} {t('currency')}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      
      <SupportChat />
      
      {/* Product Sheet */}
      <ProductSheet
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
};

export default Favorites;