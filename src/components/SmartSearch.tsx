import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { catalogPrice, filterCatalog, productName } from '@/lib/catalog';
import { getOptimizedImageUrl, imageFallback, PRODUCT_IMAGE_SIZES } from '@/lib/imageOptimization';
import type { Product } from '@/types';

export default function SmartSearch({ onSelectProduct }: { onSelectProduct: (product: Product) => void }) {
  const { products, productsLoading, searchQuery, setSearchQuery } = useStore();
  const { t, language } = useLanguage();
  const { getProductPromotion } = useSharedPromotions();
  const input = useRef<HTMLInputElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const category = location.pathname === '/' ? params.get('category') : null;
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const expanded = open && !!searchQuery.trim() && !productsLoading;
  const items = useMemo(() => expanded
    ? filterCatalog(products, searchQuery, category, 'newest', language).slice(0, 6)
    : [], [expanded, products, searchQuery, language, category]);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (event.key !== '/' || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest('input,select,textarea,[contenteditable]')) return;
      if (document.querySelector('[aria-modal=true], [role=dialog], [role=menu]')) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    }
    document.addEventListener('keydown', focusSearch);
    return () => document.removeEventListener('keydown', focusSearch);
  }, []);

  const select = (product: Product) => {
    setOpen(false);
    setActive(-1);
    input.current?.blur();
    onSelectProduct(product);
  };

  return (
    <form role="search" className="relative" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }} onSubmit={e => {
      e.preventDefault();
      if (expanded && items[active]) return select(items[active]);
      setOpen(false);
      input.current?.blur();
      if (location.pathname !== '/') navigate('/');
      requestAnimationFrame(() => document.getElementById('catalog')?.scrollIntoView());
    }}>
      <Search size={20} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-primary" />
      <input role="combobox" aria-keyshortcuts="/" enterKeyHint="search" aria-label={t('searchProducts')} aria-expanded={expanded}
        aria-autocomplete="list" aria-controls={expanded ? id : undefined}
        aria-activedescendant={expanded && items[active] ? id + active : undefined}
        ref={input} autoComplete="off" placeholder={t('searchProducts')} value={searchQuery}
        onFocus={() => { setOpen(true); setActive(-1); }}
        onChange={e => { setSearchQuery(e.target.value); setOpen(true); setActive(-1); }}
        onKeyDown={e => {
          if (e.key === 'Escape') { setOpen(false); setActive(-1); }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
            const next = e.key === 'ArrowDown' ? Math.min(items.length - 1, active + 1) : Math.max(-1, active - 1);
            setActive(next);
            document.getElementById(id + next)?.scrollIntoView({ block: 'nearest' });
          }
        }}
        className="h-11 w-full rounded-2xl border bg-secondary/60 px-11 text-base placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20" />
      {!searchQuery && <kbd aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 hidden size-6 -translate-y-1/2 place-items-center rounded-md border bg-card text-xs text-muted-foreground xl:grid">/</kbd>}
      {searchQuery && <button type="button" aria-label={t('clearSearch')}
        className="absolute end-1 top-1 grid size-9 place-items-center rounded-full hover:bg-muted"
        onClick={() => { setSearchQuery(''); setActive(-1); input.current?.focus(); }}>
        <X size={18} />
      </button>}
      {expanded && (
        <div role="listbox" id={id} aria-label={t('results')}
          className="absolute inset-x-0 top-full mt-2 max-h-[50dvh] overflow-auto overscroll-contain rounded-2xl border bg-popover p-1 shadow-xl">
          {!items.length && <div role="option" aria-disabled="true" aria-selected="false" className="p-4 text-center">{t('noProducts')}</div>}
          {items.map((item, index) => (
            <button type="button" role="option" key={item.id} id={id + index} tabIndex={-1}
              aria-selected={index === active} onMouseDown={e => e.preventDefault()} onClick={() => select(item)}
              className="flex w-full items-center gap-3 rounded-xl p-2 text-start hover:bg-secondary aria-selected:bg-secondary">
              <img onError={e => imageFallback(e.currentTarget, item.image)} src={getOptimizedImageUrl(item.image, PRODUCT_IMAGE_SIZES.thumbnail)} width="42" height="42" className="size-11 rounded-lg object-cover" alt="" />
              <span className="line-clamp-2 flex-1 text-sm" dir="auto">{productName(item, language)}</span>
              <span className="text-sm font-bold text-primary">
                {catalogPrice(item, getProductPromotion(item.id, item.category)?.discountPercentage).toLocaleString()} {t('currency')}
              </span>
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
