import { Link, useLocation, Outlet } from 'react-router-dom';
import { Package, ShoppingBag, BarChart3, Home, Grid3X3, Settings, MessageSquare, Users, ShoppingCart, ClipboardList, Star, Sparkles, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import CloudBackground from '@/components/CloudBackground';

const AdminLayout = () => {
  const location = useLocation();

  const navItems = [
    { path: '/cloud-admin-panel', label: 'المنتجات', icon: Package, exact: true },
    { path: '/cloud-admin-panel/orders', label: 'الطلبات', icon: ShoppingBag },
    { path: '/cloud-admin-panel/preorders', label: 'الطلبات المسبقة', icon: Clock },
    { path: '/cloud-admin-panel/special-orders', label: 'طلبات خاصة', icon: ClipboardList },
    { path: '/cloud-admin-panel/customers', label: 'الزبائن', icon: Users },
    { path: '/cloud-admin-panel/purchases', label: 'مخزون المتجر', icon: ShoppingCart },
    { path: '/cloud-admin-panel/categories', label: 'الأقسام', icon: Grid3X3 },
    { path: '/cloud-admin-panel/support', label: 'الدعم', icon: MessageSquare },
    { path: '/cloud-admin-panel/reviews', label: 'التقييمات', icon: Star },
    { path: '/cloud-admin-panel/promotions', label: 'العروض', icon: Sparkles },
    { path: '/cloud-admin-panel/reports', label: 'التقارير', icon: BarChart3 },
    { path: '/cloud-admin-panel/settings', label: 'الإعدادات', icon: Settings },
  ];

  const isActive = (path: string, exact?: boolean) => {
    if (exact) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      {/* Shared background */}
      <CloudBackground />

      <div className="flex min-h-screen w-full max-w-full overflow-x-hidden">
        {/* Sidebar - Fixed */}
        <aside className="hidden md:flex flex-col w-64 bg-card/80 backdrop-blur-md border-l border-border fixed top-0 right-0 h-screen z-20">
          {/* Logo */}
          <div className="p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <img 
                src="/logo.png" 
                alt="Cute Smile"
                className="w-12 h-12 object-contain"
              />
              <div>
                <h1 className="font-bold text-foreground">لوحة التحكم</h1>
                <p className="text-xs text-muted-foreground">Cute Smile</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {navItems.map((item) => (
              <Link key={item.path} to={item.path}>
                <Button
                  variant="ghost"
                  className={cn(
                    'w-full justify-start gap-3 h-12 text-base font-medium transition-all',
                    isActive(item.path, item.exact) 
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg' 
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  )}
                  style={{ 
                    borderRadius: '15px',
                  }}
                >
                  <item.icon size={20} />
                  {item.label}
                </Button>
              </Link>
            ))}
          </nav>

          {/* Back to store */}
          <div className="p-4 border-t border-border">
            <Link to="/">
              <Button 
                variant="outline" 
                className="w-full gap-2 h-11"
                style={{ borderRadius: '15px' }}
              >
                <Home size={18} />
                العودة للمتجر
              </Button>
            </Link>
          </div>
        </aside>

        {/* Main Content - with margin for fixed sidebar */}
        <div className="flex-1 flex flex-col md:mr-64 w-full min-w-0 max-w-full">
          {/* Mobile Header */}
          <header className="md:hidden sticky top-0 z-50 bg-card/90 backdrop-blur-md border-b border-border w-full">
            <div className="px-3 py-2">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <img 
                    src="/logo.png" 
                    alt="Cute Smile"
                    className="w-8 h-8 object-contain"
                  />
                  <span className="font-bold text-foreground text-sm">لوحة التحكم</span>
                </div>
                <Link to="/">
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="gap-1 h-8 text-xs px-2"
                    style={{ borderRadius: '15px' }}
                  >
                    <Home size={14} />
                    المتجر
                  </Button>
                </Link>
              </div>
              
              {/* Mobile Nav */}
              <div className="flex gap-1 overflow-x-auto pb-1 -mx-3 px-3 scrollbar-hide">
                {navItems.map((item) => (
                  <Link key={item.path} to={item.path}>
                    <Button
                      variant={isActive(item.path, item.exact) ? 'default' : 'outline'}
                      size="sm"
                      className="gap-1 whitespace-nowrap shrink-0 text-[11px] px-2 h-7"
                      style={{ borderRadius: '20px' }}
                    >
                      <item.icon size={12} />
                      {item.label}
                    </Button>
                  </Link>
                ))}
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 p-1.5 sm:p-3 md:p-8 relative z-10 w-full min-w-0 max-w-full">
            <div 
              className="bg-card/70 backdrop-blur-sm border border-border shadow-xl min-h-full p-1.5 sm:p-3 md:p-6 w-full min-w-0 overflow-x-auto"
              style={{ borderRadius: '15px' }}
            >
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
