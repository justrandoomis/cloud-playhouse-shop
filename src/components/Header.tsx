import { lazy, Suspense, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CircleHelp, User, Heart, LogIn, LogOut, MapPin, Bell, Music, Pause, ShoppingCart, Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
import { useStore } from '@/context/StoreContext';
import { useToast } from '@/hooks/use-toast';
import { useMusic } from '@/hooks/useMusic';
import { useNotifications } from '@/hooks/useNotifications';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import SmartSearch from './SmartSearch';

import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';
import { Product } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';

const AuthSheet = lazy(() => import('./AuthSheet'));

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { getCartItemsCount, setSearchQuery } = useStore();
  const cartCount = getCartItemsCount();
  const { user, isAdmin, signOut } = useAuth();
  const { favoritesCount } = useFavorites();
  const { t, language } = useLanguage();
  const { tracks, isPlaying, toggle, currentTrack } = useMusic();
  const { notifications: dbNotifications, unreadCount: dbUnreadCount, markAsRead: markDbRead, markAllAsRead: markAllDbRead } = useNotifications();
  const [showAuthSheet, setShowAuthSheet] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const dateLocale = language === 'ar' ? ar : enUS;

  const handleProductSelect = (product: Product) => {
    const params = new URLSearchParams(location.pathname === '/' ? location.search : '');
    params.set('product', product.id);
    navigate('/?' + params, { state: { fromCatalog: true } });
  };

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) return toast({ title: t('logoutFailed'), variant: 'destructive' });
    navigate('/');
  };

  return (
    <header className="shop-header sticky top-0 z-40 border-b bg-card/95 backdrop-blur-xl">
      <div className="mx-auto max-w-[1280px] px-4 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-2 pb-3 sm:flex-nowrap sm:gap-5 sm:py-1.5">
          <Link to="/" className="shrink-0" onClick={() => setSearchQuery('')}>
            <img src="/logo.png" alt="Cute Smile" width={76} height={64}
              className="h-[62px] w-[76px] bg-transparent object-contain drop-shadow-sm sm:h-[66px] sm:w-[82px]" />
          </Link>

          <nav aria-label={t('home')} className="shop-links hidden items-center gap-5 font-bold lg:flex">
            {[['/', 'home'], ['/reels', 'reels'], ['/global-chat', 'support'], ['/special-order', 'specialOrder']].map(([path, label]) => (
              <NavLink key={path} to={path} className="whitespace-nowrap py-3 text-muted-foreground transition-colors hover:text-primary aria-[current=page]:text-primary"
                onClick={() => { if (path === '/') setSearchQuery(''); }}>
                {t(label)}
              </NavLink>
            ))}
          </nav>

          <div className="order-last w-full min-w-0 sm:order-none sm:flex-1 lg:mx-4">
            <SmartSearch onSelectProduct={handleProductSelect} />
          </div>

          <div className="shop-tools flex shrink-0 items-center gap-0.5">
            <Link aria-label={t('helpCenter')} title={t('helpCenter')} to="/help"
              className="grid size-10 place-items-center rounded-full hover:bg-secondary">
              <CircleHelp size={19} />
            </Link>
            <ThemeToggle />
            <LanguageSwitcher />
            <Link to="/favorites" title={t('favorites')} aria-label={t('favorites') + ' ' + favoritesCount}
              className="relative grid size-10 place-items-center rounded-full hover:bg-secondary">
              <Heart size={20} />
              {favoritesCount > 0 && <span className="shop-badge">{favoritesCount}</span>}
            </Link>
            <Link to="/cart" title={t('cart')} aria-label={t('cart') + ' ' + cartCount}
              className="relative hidden size-10 place-items-center rounded-full hover:bg-secondary lg:grid">
              <ShoppingCart size={20} />
              {cartCount > 0 && <span className="shop-badge">{cartCount}</span>}
            </Link>

            {/* Account Dropdown */}
            <DropdownMenu dir={language === 'en' ? 'ltr' : 'rtl'}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t('myAccount')} title={t('myAccount')} className="relative rounded-full bg-primary/15 text-primary">
                  <User size={20} />
                  {dbUnreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] rounded-full h-4 w-4 flex items-center justify-center">
                      {dbUnreadCount > 9 ? '9+' : dbUnreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-60 bg-card max-h-[80dvh] overflow-y-auto p-2 shadow-xl [&_[role=menuitem]]:min-h-11 [&_[role=menuitem]]:rounded-xl"
                style={{ borderRadius: '20px' }}
              >
                {user ? (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/profile?tab=profile" className="flex items-center gap-2 cursor-pointer">
                        <User size={16} className="text-primary" />
                        {t('myAccount')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to="/profile?tab=orders" className="flex items-center gap-2 cursor-pointer">
                        <ShoppingCart size={16} className="text-primary" />
                        {t('myOrders')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/profile?tab=addresses" className="flex items-center gap-2 cursor-pointer">
                        <MapPin size={16} className="text-primary" />
                        {t('addresses')}
                      </Link>
                    </DropdownMenuItem>
                    
                    {/* Notifications */}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={(e) => {
                        e.preventDefault();
                        setShowNotifications(!showNotifications);
                      }}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Bell size={16} className="text-primary" />
                      {t('notifications')}
                      {dbUnreadCount > 0 && (
                        <span className="mr-auto bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full">
                          {dbUnreadCount}
                        </span>
                      )}
                    </DropdownMenuItem>
                    
                    {showNotifications && (
                      <div className="px-2 py-1 max-h-48 overflow-y-auto bg-muted/30 rounded-lg mx-1 mb-1">
                        {dbNotifications.length === 0 ? (
                          <p className="text-xs text-muted-foreground text-center py-2">{t('noNotifications')}</p>
                        ) : (
                          <>
                            {dbUnreadCount > 0 && (
                              <button 
                                onClick={markAllDbRead}
                                className="text-xs text-primary hover:underline w-full text-center py-1"
                              >
                                {t('readAll')}
                              </button>
                            )}
                            {dbNotifications.slice(0, 10).map((notification) => (
                              <button type="button"
                                key={notification.id}
                                onClick={() => markDbRead(notification.id)}
                                className={`w-full text-start p-2 rounded-lg cursor-pointer text-xs mb-1 ${
                                  !notification.isRead ? 'bg-primary/10' : 'bg-background'
                                }`}
                              >
                                <p className={`${!notification.isRead ? 'font-bold' : ''}`}>
                                  {notification.title}
                                </p>
                                <p className="text-muted-foreground line-clamp-1">{notification.message}</p>
                                <p className="text-muted-foreground text-[10px] mt-1">
                                  {formatDistanceToNow(notification.createdAt, { addSuffix: true, locale: dateLocale })}
                                </p>
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                    )}

                    {/* Music Player */}
                    {tracks.length > 0 && (
                      <DropdownMenuItem 
                        onClick={(e) => {
                          e.preventDefault();
                          toggle();
                        }}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        {isPlaying ? (
                          <Pause size={16} className="text-primary" />
                        ) : (
                          <Music size={16} className="text-primary" />
                        )}
                        {isPlaying ? t('pauseMusic') : t('playMusic')}
                        {currentTrack && (
                          <span className="mr-auto text-[10px] text-muted-foreground truncate max-w-20">
                            {currentTrack.title}
                          </span>
                        )}
                      </DropdownMenuItem>
                    )}

                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link to="/cloud-admin-panel" className="flex items-center gap-2 cursor-pointer">
                            <Cloud size={16} className="text-primary fill-primary/20" />
                            {t('controlPanel')}
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={handleSignOut}
                      className="flex items-center gap-2 cursor-pointer text-destructive"
                    >
                      <LogOut size={16} />
                      {t('logout')}
                    </DropdownMenuItem>
                  </>
                ) : (
                  <>
                    <DropdownMenuItem 
                      onClick={() => setShowAuthSheet(true)}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <LogIn size={16} className="text-primary" />
                      {t('login')}
                    </DropdownMenuItem>
                    
                    {tracks.length > 0 && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={(e) => {
                            e.preventDefault();
                            toggle();
                          }}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          {isPlaying ? (
                            <Pause size={16} className="text-primary" />
                          ) : (
                            <Music size={16} className="text-primary" />
                          )}
                          {isPlaying ? t('pauseMusic') : t('playMusic')}
                        </DropdownMenuItem>
                      </>
                    )}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
      
      {showAuthSheet && <Suspense fallback={null}>
        <AuthSheet open={showAuthSheet} onOpenChange={setShowAuthSheet} />
      </Suspense>}
    </header>
  );
};

export default Header;
