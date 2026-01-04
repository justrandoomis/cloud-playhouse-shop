import { Link } from 'react-router-dom';
import { ShoppingCart, Cloud, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/context/StoreContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

const Header = () => {
  const { getCartItemsCount } = useStore();
  const itemsCount = getCartItemsCount();

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-md border-b border-border shadow-cloud">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="relative">
              <Cloud 
                size={40} 
                className="text-primary fill-primary/20 group-hover:scale-110 transition-transform" 
              />
            </div>
            <span className="text-2xl font-bold text-foreground">
              سحابة <span className="text-primary">الألعاب</span>
            </span>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center gap-3">
            <Link to="/cart">
              <Button variant="ghost" size="icon" className="relative">
                <ShoppingCart size={24} />
                {itemsCount > 0 && (
                  <Badge 
                    className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs bg-primary text-primary-foreground"
                  >
                    {itemsCount}
                  </Badge>
                )}
              </Button>
            </Link>
            
            {/* Account Settings - Cloud Shaped */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="relative overflow-hidden transition-all duration-300 hover:scale-105"
                  style={{
                    borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%',
                  }}
                >
                  <Cloud 
                    size={20} 
                    className="absolute text-primary/20 fill-primary/10" 
                  />
                  <User size={18} className="relative z-10" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                className="w-48"
                style={{
                  borderRadius: '20px',
                }}
              >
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
