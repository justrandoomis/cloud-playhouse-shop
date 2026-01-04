import { Link, useLocation, Outlet } from 'react-router-dom';
import { Cloud, Package, ShoppingBag, BarChart3, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const AdminLayout = () => {
  const location = useLocation();

  const navItems = [
    { path: '/admin', label: 'المنتجات', icon: Package, exact: true },
    { path: '/admin/orders', label: 'الطلبات', icon: ShoppingBag },
    { path: '/admin/reports', label: 'التقارير', icon: BarChart3 },
  ];

  const isActive = (path: string, exact?: boolean) => {
    if (exact) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-background">
      {/* Decorative clouds */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <Cloud 
          size={200} 
          className="absolute top-10 right-10 text-primary/5 fill-primary/5 animate-pulse" 
          style={{ animationDuration: '4s' }}
        />
        <Cloud 
          size={150} 
          className="absolute top-40 left-20 text-primary/5 fill-primary/5 animate-pulse" 
          style={{ animationDuration: '5s' }}
        />
        <Cloud 
          size={100} 
          className="absolute bottom-20 right-1/4 text-primary/5 fill-primary/5 animate-pulse" 
          style={{ animationDuration: '6s' }}
        />
      </div>

      {/* Header */}
      <header 
        className="sticky top-0 z-50 bg-card/90 backdrop-blur-md border-b border-border shadow-cloud"
      >
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div 
                className="p-2 bg-primary/10"
                style={{
                  borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%',
                }}
              >
                <Cloud size={28} className="text-primary fill-primary/30" />
              </div>
              <span className="text-xl font-bold text-foreground">
                لوحة <span className="text-primary">التحكم</span>
              </span>
            </div>

            <Link to="/">
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2 transition-all duration-300 hover:scale-105"
                style={{
                  borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
                }}
              >
                <Home size={18} />
                <span className="hidden sm:inline">العودة للمتجر</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-card/60 backdrop-blur-sm border-b border-border relative z-10">
        <div className="container mx-auto px-4">
          <ScrollArea className="w-full">
            <div className="flex gap-2 py-3">
              {navItems.map((item) => (
                <Link key={item.path} to={item.path}>
                  <Button
                    variant={isActive(item.path, item.exact) ? 'default' : 'ghost'}
                    size="sm"
                    className={cn(
                      'gap-2 whitespace-nowrap transition-all duration-300',
                      isActive(item.path, item.exact) && 'shadow-md'
                    )}
                    style={{
                      borderRadius: isActive(item.path, item.exact) 
                        ? '50% 50% 50% 50% / 40% 40% 40% 40%' 
                        : '20px',
                    }}
                  >
                    <item.icon size={18} />
                    {item.label}
                  </Button>
                </Link>
              ))}
            </div>
            <ScrollBar orientation="horizontal" className="invisible" />
          </ScrollArea>
        </div>
      </nav>

      {/* Content */}
      <main className="container mx-auto px-4 py-8 relative z-10">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
