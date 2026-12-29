import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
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

function Navigation({ current, onSelect }: { current: string; onSelect?: () => void }) {
  const navigation = useRef<HTMLElement>(null);

  useEffect(() => {
    const list = navigation.current;
    const selected = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !selected) return;
    // Keep the selected item visible on shorter screens without scrolling the page.
    const outer = list.getBoundingClientRect();
    const inner = selected.getBoundingClientRect();
    if (inner.bottom > outer.bottom || inner.top < outer.top) {
      list.scrollTop += inner.top - outer.top - (outer.height - inner.height) / 2;
    }
  }, [current]);

  return (
    <nav ref={navigation} className="admin-links" aria-label="أقسام لوحة التحكم">
      {groups.map(group => (
        <section key={group.label}>
          <h2>{group.label}</h2>
          {group.links.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={root + path}
              onClick={onSelect}
              aria-current={current === path ? 'page' : undefined}
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </section>
      ))}
    </nav>
  );
}

const AdminLayout = () => {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const path = pathname.replace(/\/$/, '').slice(root.length);
  const group = groups.find(group => group.links.some(item => item.path === path));
  const section = group?.links.find(item => item.path === path);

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
        <Navigation current={path} />
      </aside>
      <div className="admin-workspace">
        <header className="admin-toolbar">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger className="admin-menu" aria-label={`${section?.label || 'لوحة التحكم'}، فتح قائمة الإدارة`}>
              <Menu size={22} aria-hidden="true" />
              <span>{section?.label}</span>
            </SheetTrigger>
            <SheetContent
              side="right"
              dir="rtl"
              lang="ar"
              className="admin-drawer"
              onOpenAutoFocus={event => {
                const current = event.target instanceof HTMLElement
                  ? event.target.querySelector<HTMLElement>('[aria-current="page"]')
                  : null;
                if (current) {
                  event.preventDefault();
                  current.focus({ preventScroll: true });
                }
              }}
            >
              <SheetTitle>لوحة التحكم</SheetTitle>
              <SheetDescription className="sr-only">اختر القسم المطلوب</SheetDescription>
              <Navigation current={path} onSelect={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="admin-breadcrumb" aria-live="polite">
            {group?.label}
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
