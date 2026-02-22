import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingCart, Play, MessageCircle, ClipboardList } from 'lucide-react';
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
  const [showSupport, setShowSupport] = useState(false);
  const [showSpecialOrder, setShowSpecialOrder] = useState(false);

  const items = [
    { path: '/', icon: Home, label: t('home') || 'الرئيسية', type: 'link' as const },
    { path: '/cart', icon: ShoppingCart, label: t('cart') || 'السلة', badge: cartCount, type: 'link' as const },
    { path: '/reels', icon: Play, label: t('reels') || 'ريلز', type: 'link' as const },
    { id: 'support', icon: MessageCircle, label: t('support') || 'الدعم', type: 'action' as const },
    { id: 'special', icon: ClipboardList, label: 'طلب خاص', type: 'action' as const },
  ];

  // Hide on admin pages
  if (location.pathname.startsWith('/cloud-admin-panel')) return null;

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
        <div className="absolute inset-0 bg-card/85 backdrop-blur-xl border-t border-border/40" />
        
        <div className="relative flex items-center justify-around h-[64px] px-1">
          {items.map((item) => {
            const isLink = item.type === 'link';
            const isActive = isLink && (
              item.path === '/' 
                ? location.pathname === '/' 
                : location.pathname.startsWith(item.path!)
            );
            const isActionActive = !isLink && (
              (item.id === 'support' && showSupport) || 
              (item.id === 'special' && showSpecialOrder)
            );
            const Icon = item.icon;

            const content = (
              <>
                <div 
                  className={`absolute top-1 h-[3px] rounded-full bg-primary transition-all duration-500 ease-out ${
                    isActive || isActionActive ? 'w-8 opacity-100' : 'w-0 opacity-0'
                  }`}
                />

                <div className={`relative flex items-center justify-center transition-all duration-300 ease-out ${
                  isActive || isActionActive
                    ? 'w-11 h-11 bg-primary/12 rounded-2xl -translate-y-0.5 scale-105' 
                    : 'w-10 h-10 rounded-xl scale-100'
                }`}>
                  <Icon 
                    size={21} 
                    strokeWidth={isActive || isActionActive ? 2.5 : 1.8}
                    className={`transition-all duration-300 ease-out ${
                      isActive || isActionActive
                        ? 'text-primary' 
                        : 'text-muted-foreground group-hover:text-foreground'
                    }`}
                  />
                  
                  {'badge' in item && item.badge !== undefined && item.badge > 0 && (
                    <span className={`absolute -top-1 -right-1 text-[9px] font-bold rounded-full h-[18px] min-w-[18px] flex items-center justify-center px-1 shadow-sm bg-primary text-primary-foreground transition-transform duration-300 ${
                      isActive ? 'scale-110' : 'scale-100'
                    }`}>
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>

                <span className={`text-[10px] leading-none mt-0.5 transition-all duration-300 ease-out ${
                  isActive || isActionActive
                    ? 'text-primary font-bold opacity-100' 
                    : 'text-muted-foreground font-medium opacity-70'
                }`}>
                  {item.label}
                </span>
              </>
            );

            if (isLink) {
              return (
                <Link
                  key={item.path}
                  to={item.path!}
                  onClick={triggerHaptic}
                  className="relative flex flex-col items-center justify-center flex-1 h-full group"
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                onClick={() => {
                  triggerHaptic();
                  if (item.id === 'support') {
                    setShowSupport(true);
                    setShowSpecialOrder(false);
                  } else {
                    setShowSpecialOrder(true);
                    setShowSupport(false);
                  }
                }}
                className="relative flex flex-col items-center justify-center flex-1 h-full group"
              >
                {content}
              </button>
            );
          })}
        </div>
        <div className="relative h-[env(safe-area-inset-bottom)] bg-card/85" />
      </nav>

      {/* Render Support Chat & Special Order as overlays triggered from bottom nav */}
      {showSupport && <SupportOverlay onClose={() => setShowSupport(false)} />}
      {showSpecialOrder && <SpecialOrderOverlay onClose={() => setShowSpecialOrder(false)} />}
    </>
  );
};

// Lazy-loaded overlay wrappers
import { lazy, Suspense } from 'react';

const SupportChatLazy = lazy(() => import('@/components/SupportChat'));
const SpecialOrderLazy = lazy(() => import('@/components/SpecialOrderButton'));

const SupportOverlay = ({ onClose }: { onClose: () => void }) => (
  <Suspense fallback={null}>
    <SupportChatLazy autoOpen onClose={onClose} />
  </Suspense>
);

const SpecialOrderOverlay = ({ onClose }: { onClose: () => void }) => (
  <Suspense fallback={null}>
    <SpecialOrderLazy autoOpen onClose={onClose} />
  </Suspense>
);

export default BottomNav;
