import { Link, useLocation, Outlet } from 'react-router-dom';
import { Cloud, Package, ShoppingBag, BarChart3, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const AdminLayout = () => {
  const location = useLocation();

  const navItems = [
    { path: '/admin', label: 'المنتجات', icon: Package, exact: true },
    { path: '/admin/orders', label: 'الطلبات', icon: ShoppingBag },
    { path: '/admin/reports', label: 'التقارير المالية', icon: BarChart3 },
  ];

  const isActive = (path: string, exact?: boolean) => {
    if (exact) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card border-b border-border shadow-cloud">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Cloud size={32} className="text-primary fill-primary/20" />
              <span className="text-xl font-bold text-foreground">
                لوحة <span className="text-primary">التحكم</span>
              </span>
            </div>

            <Link to="/">
              <Button variant="outline" size="sm" className="gap-2">
                <Home size={18} />
                <span className="hidden sm:inline">العودة للمتجر</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-card/50 border-b border-border">
        <div className="container mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto py-2">
            {navItems.map((item) => (
              <Link key={item.path} to={item.path}>
                <Button
                  variant={isActive(item.path, item.exact) ? 'default' : 'ghost'}
                  size="sm"
                  className={cn(
                    'gap-2 whitespace-nowrap',
                    isActive(item.path, item.exact) && 'shadow-md'
                  )}
                >
                  <item.icon size={18} />
                  {item.label}
                </Button>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="container mx-auto px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
