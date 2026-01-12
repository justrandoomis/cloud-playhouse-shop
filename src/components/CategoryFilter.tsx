import { Cloud, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useTranslatedCategories } from '@/hooks/useCategories';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/context/LanguageContext';

interface CategoryFilterProps {
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

const CategoryFilter = ({ selectedCategory, onSelectCategory }: CategoryFilterProps) => {
  const { language, t } = useLanguage();
  const { categories, loading } = useTranslatedCategories(language);

  if (loading) {
    return (
      <div className="mb-8">
        <div className="flex gap-3 pb-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton 
              key={i} 
              className="h-12 w-24" 
              style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8">
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-3 pb-4">
          {/* All Category */}
          <Button
            variant={selectedCategory === null ? "default" : "outline"}
            onClick={() => onSelectCategory(null)}
            className="relative flex items-center gap-2 px-6 py-6 rounded-2xl min-w-[100px] transition-all duration-300 hover:scale-105"
            style={{
              borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%',
            }}
          >
            <Sparkles size={18} className={selectedCategory === null ? "fill-primary-foreground/30" : "fill-primary/30 text-primary"} />
            <span>{t('allCategories')}</span>
          </Button>
          
          {categories.map((category) => {
            // Use originalName for selection logic (Arabic name for database consistency)
            const categoryKey = category.originalName;
            return (
              <Button
                key={category.id}
                variant={selectedCategory === categoryKey ? "default" : "outline"}
                onClick={() => onSelectCategory(categoryKey)}
                className="relative flex items-center gap-2 px-6 py-6 min-w-[120px] transition-all duration-300 hover:scale-105"
                style={{
                  borderRadius: '40% 60% 40% 60% / 50% 40% 60% 50%',
                }}
              >
                <Cloud size={18} className={selectedCategory === categoryKey ? "fill-primary-foreground/30" : "fill-primary/30 text-primary"} />
                <span>{category.displayName}</span>
              </Button>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" className="invisible" />
      </ScrollArea>
    </div>
  );
};

export default CategoryFilter;
