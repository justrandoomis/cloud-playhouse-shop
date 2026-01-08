import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Cloud, User, Heart, LogIn, LogOut, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/hooks/useAuth';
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
import { Product } from '@/types';

const Header = () => {
  const navigate = useNavigate();
  const { getCartItemsCount } = useStore();
  const { user, isAdmin, signOut } = useAuth();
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
            <div className="relative">
              <Cloud 
                size={36} 
                className="text-primary fill-primary/20 group-hover:scale-110 transition-transform" 
              />
            </div>
            <span className="text-lg sm:text-xl font-bold text-foreground hidden sm:block">
              سحابة <span className="text-primary">الألعاب</span>
            </span>
          </Link>

          {/* Smart Search - Wider */}
          <div className="flex-1 max-w-xl mx-2">
            <SmartSearch onSelectProduct={handleProductSelect} />
          </div>

          {/* Navigation */}
          <nav className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Notifications */}
            <NotificationDropdown />
            
            {/* Cart */}
            <Link to="/cart">
              <Button variant="ghost" size="icon" className="p-0 h-auto w-auto">
                <CloudIcon icon={ShoppingCart} size={18} badge={itemsCount} />
              </Button>
            </Link>
            
            {/* Account Settings - With Favorites inside */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="p-0 h-auto w-auto">
                  <CloudIcon icon={User} size={18} />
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
                      <Link to="/profile" className="flex items-center gap-2 cursor-pointer">
                        <User size={16} className="text-primary" />
                        حسابي
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/profile?tab=orders" className="flex items-center gap-2 cursor-pointer">
                        <ShoppingCart size={16} className="text-primary" />
                        طلباتي
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/profile?tab=favorites" className="flex items-center gap-2 cursor-pointer">
                        <Heart size={16} className="text-primary" />
                        المفضلة
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/profile?tab=settings" className="flex items-center gap-2 cursor-pointer">
                        <Settings size={16} className="text-primary" />
                        الإعدادات
                      </Link>
                    </DropdownMenuItem>
                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link to="/cloud-admin-panel" className="flex items-center gap-2 cursor-pointer">
                            <Cloud size={16} className="text-primary fill-primary/20" />
                            لوحة التحكم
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
                      تسجيل الخروج
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem 
                    onClick={() => setShowAuthSheet(true)}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <LogIn size={16} className="text-primary" />
                    تسجيل الدخول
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
