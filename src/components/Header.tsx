import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Heart, LogIn, LogOut, MapPin, Bell, Music, Pause, ShoppingCart, Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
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
import CloudIcon from './CloudIcon';
import AuthSheet from './AuthSheet';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';
import { Product } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';

const Header = () => {
  const navigate = useNavigate();
  const { user, isAdmin, signOut } = useAuth();
  const { favoritesCount } = useFavorites();
  const { t, language } = useLanguage();
  const { tracks, isPlaying, toggle, currentTrack } = useMusic();
  const { notifications: dbNotifications, unreadCount: dbUnreadCount, markAsRead: markDbRead, markAllAsRead: markAllDbRead } = useNotifications();
  const [showAuthSheet, setShowAuthSheet] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const dateLocale = language === 'ar' ? ar : enUS;

  const handleProductSelect = (product: Product) => {
    navigate(`/?product=${product.id}`);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-md border-b border-border shadow-cloud">
      <div className="container mx-auto px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          {/* Logo */}
          <Link to="/" className="flex items-center shrink-0">
            <img 
              src="/logo.png" 
              alt="Cute Smile"
              width={36}
              height={36}
              className="h-9 w-9 object-contain hover:scale-110 transition-transform rounded-full dark:brightness-110 dark:drop-shadow-[0_0_4px_hsl(var(--primary)/0.3)]"
              style={{ background: 'transparent' }}
            />
          </Link>

          {/* Smart Search */}
          <div className="flex-1 max-w-xl mx-2">
            <SmartSearch onSelectProduct={handleProductSelect} />
          </div>

          {/* Right side: Theme + Language + Favorites + Account */}
          <div className="flex items-center gap-0.5 shrink-0">
            <ThemeToggle />
            <LanguageSwitcher />

            {/* Favorites */}
            <Link to="/favorites">
              <Button variant="ghost" size="icon" className="p-0 h-auto w-auto min-w-0">
                <CloudIcon icon={Heart} size={16} badge={favoritesCount} />
              </Button>
            </Link>

            {/* Account Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="p-0 h-auto w-auto min-w-0 relative">
                  <CloudIcon icon={User} size={16} />
                  {dbUnreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] rounded-full h-4 w-4 flex items-center justify-center">
                      {dbUnreadCount > 9 ? '9+' : dbUnreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                className="w-56 bg-card max-h-[80vh] overflow-y-auto"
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
                              <div
                                key={notification.id}
                                onClick={() => markDbRead(notification.id)}
                                className={`p-2 rounded-lg cursor-pointer text-xs mb-1 ${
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
                              </div>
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
      
      <AuthSheet 
        open={showAuthSheet} 
        onOpenChange={setShowAuthSheet}
      />
    </header>
  );
};

export default Header;
