import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCategories } from '@/hooks/useCategories';
import { useLanguage } from '@/context/LanguageContext';
import { useCategoryTranslation } from '@/hooks/useCategoryTranslation';
import CategoryArt from './CategoryArt';

interface CategoryFilterProps {
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

export default function CategoryFilter({ selectedCategory, onSelectCategory }: CategoryFilterProps) {
  const { language, t, dir } = useLanguage();
  const { categories, loading } = useCategories();
  const { getTranslatedName } = useCategoryTranslation(categories, language);
  const strip = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ before: false, after: false });
  const filters = [{ id: 'all', name: null, label: t('allCategories') },
    ...categories.map(category => ({
      id: category.id, name: category.name, label: getTranslatedName(category),
    }))];

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    function measure() {
      if (!el) return;
      const offset = Math.abs(el.scrollLeft);
      const before = offset > 2;
      const after = el.scrollWidth - el.clientWidth > offset + 2;
      setEdges(old => old.before === before && old.after === after ? old : { before, after });
    }
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    if (!observer) window.addEventListener('resize', measure);
    el.addEventListener('scroll', measure);
    measure();
    return () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', measure);
      el.removeEventListener('scroll', measure);
    };
  }, [categories, language]);

  useEffect(() => {
    const el = strip.current;
    const active = el?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    if (!el || !active || el.scrollWidth <= el.clientWidth) return;
    const delta = active.getBoundingClientRect().left - el.getBoundingClientRect().left;
    if (delta < 0 || delta + active.offsetWidth > el.clientWidth + 1) {
      el.scrollLeft += delta - (el.clientWidth - active.offsetWidth) / 2;
    }
  }, [selectedCategory, categories, dir]);

  function move(amount: number) {
    const el = strip.current;
    if (el) el.scrollBy({
      left: amount * (dir === 'rtl' ? -1 : 1) * el.clientWidth * .72,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return (
    <div role="group" aria-label={t('allCategories')} className="category-rail" data-scrollable={edges.before || edges.after}>
      <div className="category-strip" ref={strip} dir={dir}>
        {filters.map(({ id, name, label }) => (
          <button key={id} type="button" className="category-option" aria-pressed={name === selectedCategory}
            onClick={() => onSelectCategory(name)}>
            <span className="category-art"><CategoryArt name={name} /></span>
            {name === null ? <><span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{t('everyCategory')}<span className="sr-only"> · {label}</span></span></> : label}
          </button>
        ))}
        {loading && <div aria-hidden className="grow animate-pulse rounded-2xl bg-secondary/50" />}
      </div>
      {(edges.before || edges.after) && <button disabled={!edges.before} className="category-arrow start-0" aria-label={t('previous')} onClick={() => move(-1)}>
        <ChevronLeft className="rtl:rotate-180" size={18} />
      </button>}
      {(edges.before || edges.after) && <button disabled={!edges.after} className="category-arrow end-0" aria-label={t('next')} onClick={() => move(1)}>
        <ChevronRight className="rtl:rotate-180" size={18} />
      </button>}
    </div>
  );
}
