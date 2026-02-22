import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingCart, Heart, Play, User } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';

const BottomNav = () => {
  const location = useLocation();
  const { getCartItemsCount } = useStore();
  const { favoritesCount } = useFavorites();
  const { t } = useLanguage();
  const cartCount = getCartItemsCount();

  const items = [
    { path: '/', icon: Home, label: t('home') || 'الرئيسية' },
    { path: '/cart', icon: ShoppingCart, label: t('cart') || 'السلة', badge: cartCount },
    { path: '/reels', icon: Play, label: t('reels') || 'ريلز' },
    { path: '/favorites', icon: Heart, label: t('favorites') || 'المفضلة', badge: favoritesCount },
    { path: '/profile', icon: User, label: t('myAccount') || 'حسابي' },
  ];

  // Hide on admin pages
  if (location.pathname.startsWith('/cloud-admin-panel')) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-xl border-t border-border/50 shadow-[0_-4px_24px_-8px_hsl(var(--primary)/0.15)] md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {items.map((item) => {
          const isActive = item.path === '/' 
            ? location.pathname === '/' 
            : location.pathname.startsWith(item.path);
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`relative flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all duration-200 ${
                isActive 
                  ? 'text-primary' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className={`relative p-1.5 rounded-xl transition-all duration-200 ${
                isActive ? 'bg-primary/10 scale-110' : ''
              }`}>
                <Icon size={20} className={isActive ? 'fill-primary/20' : ''} />
                {item.badge && item.badge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[9px] font-bold rounded-full h-4 min-w-[16px] flex items-center justify-center px-1">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] leading-tight ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
      {/* Safe area for phones with home indicator */}
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
};

export default BottomNav;
