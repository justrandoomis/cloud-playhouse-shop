import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Cloud, User, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/context/StoreContext';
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
import { Product } from '@/types';

const Header = () => {
  const navigate = useNavigate();
  const { getCartItemsCount } = useStore();
  const itemsCount = getCartItemsCount();

  const handleProductSelect = (product: Product) => {
    navigate(`/?product=${product.id}`);
  };

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-md border-b border-border shadow-cloud">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <div className="relative">
              <Cloud 
                size={40} 
                className="text-primary fill-primary/20 group-hover:scale-110 transition-transform" 
              />
            </div>
            <span className="text-xl sm:text-2xl font-bold text-foreground hidden sm:block">
              سحابة <span className="text-primary">الألعاب</span>
            </span>
          </Link>

          {/* Smart Search */}
          <SmartSearch onSelectProduct={handleProductSelect} />

          {/* Navigation */}
          <nav className="flex items-center gap-2 shrink-0">
            {/* Notifications */}
            <NotificationDropdown />
            
            {/* Favorites */}
            <Button variant="ghost" size="icon" className="p-0 h-auto w-auto">
              <CloudIcon icon={Heart} size={18} />
            </Button>
            
            {/* Cart */}
            <Link to="/cart">
              <Button variant="ghost" size="icon" className="p-0 h-auto w-auto">
                <CloudIcon icon={ShoppingCart} size={18} badge={itemsCount} />
              </Button>
            </Link>
            
            {/* Account Settings - Cloud Shaped */}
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
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center gap-2 cursor-pointer">
                    <User size={16} className="text-primary" />
                    حسابي
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/profile/orders" className="flex items-center gap-2 cursor-pointer">
                    <ShoppingCart size={16} className="text-primary" />
                    طلباتي
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/admin" className="flex items-center gap-2 cursor-pointer">
                    <Cloud size={16} className="text-primary fill-primary/20" />
                    لوحة التحكم
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="flex items-center gap-2 cursor-pointer opacity-50">
                  <User size={16} />
                  تسجيل الدخول
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;