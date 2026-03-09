import { Link, useLocation, Outlet } from 'react-router-dom';
import { Package, ShoppingBag, BarChart3, Home, Grid3X3, Settings, MessageSquare, Users, ShoppingCart, ClipboardList, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import CloudBackground from '@/components/CloudBackground';

const AdminLayout = () => {
  const location = useLocation();

  const navItems = [
    { path: '/cloud-admin-panel', label: 'المنتجات', icon: Package, exact: true },
    { path: '/cloud-admin-panel/orders', label: 'الطلبات', icon: ShoppingBag },
    { path: '/cloud-admin-panel/special-orders', label: 'طلبات خاصة', icon: ClipboardList },
    { path: '/cloud-admin-panel/customers', label: 'الزبائن', icon: Users },
    { path: '/cloud-admin-panel/purchases', label: 'مخزون المتجر', icon: ShoppingCart },
    { path: '/cloud-admin-panel/categories', label: 'الأقسام', icon: Grid3X3 },
    { path: '/cloud-admin-panel/support', label: 'الدعم', icon: MessageSquare },
    { path: '/cloud-admin-panel/reviews', label: 'التقييمات', icon: Star },
    { path: '/cloud-admin-panel/reports', label: 'التقارير', icon: BarChart3 },
    { path: '/cloud-admin-panel/settings', label: 'الإعدادات', icon: Settings },
  ];

  const isActive = (path: string, exact?: boolean) => {
    if (exact) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/20">
      {/* Decorative clouds */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <Cloud size={300} className="absolute -top-20 -right-20 text-primary/3 fill-primary/3" />
        <Cloud size={200} className="absolute top-1/3 -left-10 text-primary/5 fill-primary/5" />
        <Cloud size={150} className="absolute bottom-20 right-1/4 text-primary/3 fill-primary/3" />
      </div>

      <div className="flex min-h-screen">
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
        <div className="flex-1 flex flex-col md:mr-64">
          {/* Mobile Header */}
          <header className="md:hidden sticky top-0 z-50 bg-card/90 backdrop-blur-md border-b border-border">
            <div className="px-4 py-3">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <img 
                    src="/logo.png" 
                    alt="Cute Smile"
                    className="w-8 h-8 object-contain"
                  />
                  <span className="font-bold text-foreground">لوحة التحكم</span>
                </div>
                <Link to="/">
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="gap-1"
                    style={{ borderRadius: '15px' }}
                  >
                    <Home size={16} />
                    المتجر
                  </Button>
                </Link>
              </div>
              
              {/* Mobile Nav */}
              <div className="flex gap-1 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
                {navItems.map((item) => (
                  <Link key={item.path} to={item.path}>
                    <Button
                      variant={isActive(item.path, item.exact) ? 'default' : 'outline'}
                      size="sm"
                      className="gap-1 whitespace-nowrap shrink-0 text-xs px-2"
                      style={{ borderRadius: '20px' }}
                    >
                      <item.icon size={14} />
                      <span className="hidden xs:inline">{item.label}</span>
                    </Button>
                  </Link>
                ))}
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 p-4 md:p-8 relative z-10">
            <div 
              className="bg-card/70 backdrop-blur-sm border border-border shadow-xl min-h-full p-4 md:p-6"
              style={{ borderRadius: '25px' }}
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
