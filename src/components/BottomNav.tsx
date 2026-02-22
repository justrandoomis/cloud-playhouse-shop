import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingCart, Heart, Play, User } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuth } from '@/hooks/useAuth';

const triggerHaptic = () => {
  if (navigator.vibrate) {
    navigator.vibrate(8);
  }
};

const BottomNav = () => {
  const location = useLocation();
  const { getCartItemsCount } = useStore();
  const { favoritesCount } = useFavorites();
  const { t } = useLanguage();
  const { unreadCount } = useNotifications();
  const { user } = useAuth();
  const cartCount = getCartItemsCount();

  const items = [
    { path: '/', icon: Home, label: t('home') || 'الرئيسية' },
    { path: '/cart', icon: ShoppingCart, label: t('cart') || 'السلة', badge: cartCount },
    { path: '/reels', icon: Play, label: t('reels') || 'ريلز' },
    { path: '/favorites', icon: Heart, label: t('favorites') || 'المفضلة', badge: favoritesCount },
    { path: user ? '/profile' : '/auth', icon: User, label: t('myAccount') || 'حسابي', badge: unreadCount },
  ];

  // Hide on admin pages
  if (location.pathname.startsWith('/cloud-admin-panel')) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
      {/* Glassmorphism background */}
      <div className="absolute inset-0 bg-card/85 backdrop-blur-xl border-t border-border/40" />
      
      <div className="relative flex items-center justify-around h-[64px] px-1">
        {items.map((item) => {
          const isActive = item.path === '/' 
            ? location.pathname === '/' 
            : location.pathname.startsWith(item.path);
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={triggerHaptic}
              className="relative flex flex-col items-center justify-center flex-1 h-full group"
            >
              {/* Active indicator pill */}
              <div 
                className={`absolute top-1 h-[3px] rounded-full bg-primary transition-all duration-500 ease-out ${
                  isActive ? 'w-8 opacity-100' : 'w-0 opacity-0'
                }`}
              />

              {/* Icon container with morph animation */}
              <div className={`relative flex items-center justify-center transition-all duration-300 ease-out ${
                isActive 
                  ? 'w-11 h-11 bg-primary/12 rounded-2xl -translate-y-0.5 scale-105' 
                  : 'w-10 h-10 rounded-xl scale-100'
              }`}>
                <Icon 
                  size={21} 
                  strokeWidth={isActive ? 2.5 : 1.8}
                  className={`transition-all duration-300 ease-out ${
                    isActive 
                      ? 'text-primary' 
                      : 'text-muted-foreground group-hover:text-foreground'
                  }`}
                />
                
                {/* Badge */}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`absolute -top-1 -right-1 text-[9px] font-bold rounded-full h-[18px] min-w-[18px] flex items-center justify-center px-1 shadow-sm transition-transform duration-300 ${
                    isActive ? 'scale-110' : 'scale-100'
                  } ${
                    item.icon === Heart ? 'bg-destructive text-destructive-foreground' : 'bg-primary text-primary-foreground'
                  }`}>
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>

              {/* Label with slide animation */}
              <span className={`text-[10px] leading-none mt-0.5 transition-all duration-300 ease-out ${
                isActive 
                  ? 'text-primary font-bold opacity-100 translate-y-0' 
                  : 'text-muted-foreground font-medium opacity-70 translate-y-0'
              }`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
      {/* Safe area for phones with home indicator */}
      <div className="relative h-[env(safe-area-inset-bottom)] bg-card/85" />
    </nav>
  );
};

export default BottomNav;
