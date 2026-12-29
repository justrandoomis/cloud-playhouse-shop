import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Archive, BarChart3, ChevronLeft, ClipboardList, Clock, FileText, Grid3X3,
  Menu, MessageSquare, Package, Settings, ShoppingBag, Sparkles, Star, Store, Users,
} from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import ThemeToggle from '@/components/ThemeToggle';
import './admin.css';

const root = '/cloud-admin-panel';
const groups = [
  { label: 'المتجر', links: [
    { path: '', label: 'المنتجات', icon: Package },
    { path: '/categories', label: 'الأقسام', icon: Grid3X3 },
    { path: '/purchases', label: 'مخزون المتجر', icon: Archive },
    { path: '/promotions', label: 'العروض', icon: Sparkles },
  ] },
  { label: 'المبيعات', links: [
    { path: '/orders', label: 'الطلبات', icon: ShoppingBag },
    { path: '/preorders', label: 'الطلبات المسبقة', icon: Clock },
    { path: '/special-orders', label: 'الطلبات الخاصة', icon: ClipboardList },
    { path: '/invoices', label: 'الفواتير', icon: FileText },
    { path: '/reports', label: 'التقارير المالية', icon: BarChart3 },
  ] },
  { label: 'الزبائن', links: [
    { path: '/customers', label: 'جهات الاتصال', icon: Users },
    { path: '/support', label: 'المحادثات', icon: MessageSquare },
    { path: '/reviews', label: 'التقييمات', icon: Star },
  ] },
  { label: 'الإدارة', links: [
    { path: '/settings', label: 'الإعدادات', icon: Settings },
  ] },
];

function Navigation({ onSelect }: { onSelect?: () => void }) {
  return (
    <nav className="admin-links" aria-label="أقسام لوحة التحكم">
      {groups.map(group => (
        <div key={group.label}>
          <p>{group.label}</p>
          {group.links.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={root + path} end onClick={onSelect}>
              <Icon size={19} aria-hidden="true" />
              {label}
              <ChevronLeft className="admin-pointer" size={16} aria-hidden="true" />
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

const AdminLayout = () => {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const path = pathname.replace(/\/$/, '').slice(root.length);
  const section = groups.flatMap(group => group.links).find(item => item.path === path);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div dir="rtl" lang="ar" className="admin-shell">
      <a href="#admin-main" className="admin-skip">تخطَّ إلى المحتوى</a>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img src="/icon-192.png" alt="Cute Smile" width="48" height="48" />
          <strong>لوحة التحكم</strong>
        </div>
        <Navigation />
      </aside>
      <div className="admin-workspace">
        <header className="admin-toolbar">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger className="admin-menu" aria-label="فتح قائمة الإدارة">
              <Menu size={22} />
            </SheetTrigger>
            <SheetContent side="right" dir="rtl" lang="ar" className="admin-drawer">
              <SheetTitle>لوحة التحكم</SheetTitle>
              <SheetDescription className="sr-only">اختر القسم المطلوب</SheetDescription>
              <Navigation onSelect={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="admin-breadcrumb">
            <Link to={root}>الرئيسية</Link>
            <ChevronLeft size={15} aria-hidden="true" />
            <strong>{section?.label}</strong>
          </div>
          <ThemeToggle />
          <Link className="admin-store" to="/"><Store size={18} />عرض المتجر</Link>
        </header>
        <main id="admin-main" tabIndex={-1} className="admin-page" data-page={path.slice(1) || 'products'}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
