import { Boxes, Cloud, Gamepad2, Gem, KeyRound, LayoutGrid, Mouse, Rabbit, Shirt, ShoppingBag, ToyBrick } from 'lucide-react';
import { useCategories } from '@/hooks/useCategories';
import { useLanguage } from '@/context/LanguageContext';
import { useCategoryTranslation } from '@/hooks/useCategoryTranslation';

interface CategoryFilterProps {
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

const categoryIcons: Record<string, typeof Cloud> = {
  'بلشيز': Rabbit, 'ملابس': Shirt, 'فيكرات': Boxes, 'ميداليات': KeyRound,
  'حقائب': ShoppingBag, 'ماوس باد': Mouse, 'اوربيز': Gem, 'ماينكرافت': ToyBrick, 'ألعاب': Gamepad2,
};

export default function CategoryFilter({ selectedCategory, onSelectCategory }: CategoryFilterProps) {
  const { language, t } = useLanguage();
  const { categories, loading } = useCategories();
  const { getTranslatedName } = useCategoryTranslation(categories, language);
  const filters = [{ id: 'all', name: null, label: t('allCategories'), icon: LayoutGrid },
    ...categories.map(category => ({
      id: category.id, name: category.name, label: getTranslatedName(category),
      icon: categoryIcons[category.name.trim()] ?? Cloud,
    }))];

  return (
    <div role="group" aria-label={t('allCategories')} className="category-strip flex gap-2 overflow-x-auto py-2">
      {filters.map(({ id, name, label, icon: Icon }) => (
        <button key={id} type="button" aria-pressed={name === selectedCategory}
          onClick={e => {
            onSelectCategory(name);
            e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest' });
          }}
          className="flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border bg-card px-4 text-sm font-bold transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:grow">
          <Icon size={17} aria-hidden />{label}
        </button>
      ))}
      {loading && <div aria-hidden className="h-11 grow animate-pulse rounded-full bg-muted" />}
    </div>
  );
}
