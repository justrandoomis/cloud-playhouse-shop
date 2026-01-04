import { Cloud, Car, Baby, Puzzle, Gamepad2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CATEGORIES } from '@/types';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

interface CategoryFilterProps {
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

const categoryIcons: Record<string, React.ReactNode> = {
  'الكل': <Sparkles size={18} />,
  'دمى': <Baby size={18} />,
  'سيارات': <Car size={18} />,
  'ألغاز': <Puzzle size={18} />,
  'ألعاب إلكترونية': <Gamepad2 size={18} />,
};

const CategoryFilter = ({ selectedCategory, onSelectCategory }: CategoryFilterProps) => {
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
            <Cloud size={18} className={selectedCategory === null ? "fill-primary-foreground/30" : "fill-primary/30 text-primary"} />
            <span>الكل</span>
          </Button>
          
          {CATEGORIES.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              onClick={() => onSelectCategory(category)}
              className="relative flex items-center gap-2 px-6 py-6 min-w-[120px] transition-all duration-300 hover:scale-105"
              style={{
                borderRadius: '40% 60% 40% 60% / 50% 40% 60% 50%',
              }}
            >
              {categoryIcons[category] || <Cloud size={18} className={selectedCategory === category ? "fill-primary-foreground/30" : "fill-primary/30 text-primary"} />}
              <span>{category}</span>
            </Button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" className="invisible" />
      </ScrollArea>
    </div>
  );
};

export default CategoryFilter;
