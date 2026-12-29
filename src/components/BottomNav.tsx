import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingCart, Clapperboard, MessageCircle, ClipboardList } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';

const triggerHaptic = () => {
  if (navigator.vibrate) {
    navigator.vibrate(8);
  }
};

const BottomNav = () => {
  const location = useLocation();
  const { getCartItemsCount } = useStore();
  const { t } = useLanguage();
  const cartCount = getCartItemsCount();

  const items = [
    { path: '/', icon: Home, label: t('home') || 'الرئيسية' },
    { path: '/cart', icon: ShoppingCart, label: t('cart') || 'السلة', badge: cartCount },
    { path: '/reels', icon: Clapperboard, label: t('reels') || 'ريلز' },
    { path: '/global-chat', icon: MessageCircle, label: t('support') },
    { path: '/special-order', icon: ClipboardList, label: t('specialOrder') },
  ];

  // Hide on admin pages and reels page
  if (location.pathname.startsWith('/cloud-admin-panel')) return null;
  if (location.pathname === '/reels') return null;

  return (
    <nav className="shop-bottom-nav fixed bottom-0 left-0 right-0 z-30">
      <div className="absolute inset-0 border-t bg-card/95 shadow-[0_-5px_25px_#070b2212] backdrop-blur-xl" />
      
      <div className="relative mx-auto flex h-[68px] max-w-xl items-center justify-around px-1">
        {items.map((item) => {
          const isActive = item.path === '/' 
            ? location.pathname === '/' 
            : location.pathname.startsWith(item.path);
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              aria-current={isActive ? "page" : undefined}
              to={item.path}
              onClick={triggerHaptic}
              className="relative flex flex-col items-center justify-center flex-1 h-full group"
            >

              <div className={`relative grid h-8 w-12 place-items-center rounded-2xl transition-colors ${isActive ? 'bg-primary/15' : 'group-hover:bg-secondary'}`}>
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
                  <span className={`absolute -top-1 -right-1 text-[9px] font-bold rounded-full h-[18px] min-w-[18px] flex items-center justify-center px-1 shadow-sm bg-primary text-primary-foreground transition-transform duration-300 ${
                    isActive ? 'scale-110' : 'scale-100'
                  }`}>
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>

              {/* Label */}
              <span className={`mt-1 text-center text-[11px] leading-tight transition-colors min-[375px]:text-xs ${
                isActive 
                  ? 'text-primary font-bold opacity-100' 
                  : 'text-muted-foreground font-medium'
              }`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="relative h-[env(safe-area-inset-bottom)] bg-card/85" />
    </nav>
  );
};

export default BottomNav;
