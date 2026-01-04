import { Link } from 'react-router-dom';
import { ShoppingCart, Cloud, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/context/StoreContext';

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
          <nav className="flex items-center gap-4">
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
            
            <Link to="/admin">
              <Button variant="outline" size="sm" className="gap-2">
                <Settings size={18} />
                <span className="hidden sm:inline">لوحة التحكم</span>
              </Button>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;
