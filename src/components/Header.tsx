import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Cloud, User, MapPin, LogIn, LogOut, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/hooks/useAuth';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import SmartSearch from './SmartSearch';
import NotificationDropdown from './NotificationDropdown';
import CloudIcon from './CloudIcon';
import AuthSheet from './AuthSheet';
import LanguageSwitcher from './LanguageSwitcher';
import { Product } from '@/types';

const Header = () => {
  const navigate = useNavigate();
  const { getCartItemsCount } = useStore();
  const { user, isAdmin, signOut } = useAuth();
  const { favoritesCount } = useFavorites();
  const { t } = useLanguage();
  const itemsCount = getCartItemsCount();
  const [showAuthSheet, setShowAuthSheet] = useState(false);

  const handleProductSelect = (product: Product) => {
    navigate(`/?product=${product.id}`);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-md border-b border-border shadow-cloud">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <img 
              src="/logo.png" 
              alt="Cute Smile"
              className="h-10 w-auto object-contain group-hover:scale-110 transition-transform"
            />
          </Link>

          {/* Smart Search - Wider */}
          <div className="flex-1 max-w-xl mx-2">
            <SmartSearch onSelectProduct={handleProductSelect} />
          </div>

          {/* Navigation */}
          <nav className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            {/* Language Switcher - smaller on mobile */}
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            
            {/* Notifications */}
            <NotificationDropdown />
            
            {/* Cart */}
            <Link to="/cart">
              <Button variant="ghost" size="icon" className="p-0 h-auto w-auto min-w-0">
                <CloudIcon icon={ShoppingCart} size={16} badge={itemsCount} />
              </Button>
            </Link>
            
            {/* Language Switcher - mobile only inside menu */}
            <div className="sm:hidden">
              <LanguageSwitcher />
            </div>
            
            {/* Account Settings - With Favorites inside */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="p-0 h-auto w-auto min-w-0">
                  <CloudIcon icon={User} size={16} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                className="w-48 bg-card"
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
                      <Link to="/favorites" className="flex items-center gap-2 cursor-pointer">
                        <Heart size={16} className="text-destructive" />
                        {t('favorites')}
                        {favoritesCount > 0 && (
                          <span className="mr-auto bg-destructive/10 text-destructive text-xs px-2 py-0.5 rounded-full">
                            {favoritesCount}
                          </span>
                        )}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/profile?tab=addresses" className="flex items-center gap-2 cursor-pointer">
                        <MapPin size={16} className="text-primary" />
                        {t('addresses')}
                      </Link>
                    </DropdownMenuItem>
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
                  <DropdownMenuItem 
                    onClick={() => setShowAuthSheet(true)}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <LogIn size={16} className="text-primary" />
                    {t('login')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>
      </div>
      
      {/* Auth Sheet */}
      <AuthSheet 
        open={showAuthSheet} 
        onOpenChange={setShowAuthSheet}
      />
    </header>
  );
};

export default Header;
