import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Cloud, SlidersHorizontal } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useStore } from '@/context/StoreContext';
import { Product } from '@/types';

interface SmartSearchProps {
  onSelectProduct?: (product: Product) => void;
}

type SortOption = 'name' | 'price-asc' | 'price-desc';

const SmartSearch: React.FC<SmartSearchProps> = ({ onSelectProduct }) => {
  const { products, searchQuery, setSearchQuery } = useStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('name');
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let filtered = products;
    
    if (searchQuery.trim()) {
      filtered = products.filter(
        (product) =>
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'name':
        default:
          return a.name.localeCompare(b.name, 'ar');
      }
    });

    setSuggestions(sorted.slice(0, 6));
  }, [searchQuery, products, sortBy]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (product: Product) => {
    setSearchQuery('');
    setIsExpanded(false);
    onSelectProduct?.(product);
  };

  const clearSearch = () => {
    setSearchQuery('');
    inputRef.current?.focus();
  };

  const handleFocus = () => {
    setIsExpanded(true);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-2xl mx-auto">
      {/* Search Input - Expanded, elegant styling */}
      <div 
        className={`relative transition-all duration-300 ${
          isExpanded 
            ? 'bg-card shadow-2xl border-2 border-primary/30 scale-[1.02]' 
            : 'bg-card/90 backdrop-blur-sm border border-border/50 shadow-lg hover:shadow-xl hover:border-primary/20'
        }`}
        style={{
          borderRadius: isExpanded ? '24px 24px 0 0' : '28px',
        }}
      >
        <div className="absolute right-5 top-1/2 -translate-y-1/2 bg-primary/10 p-2.5 rounded-full">
          <Search 
            className="text-primary" 
            size={22} 
          />
        </div>
        <Input
          ref={inputRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث عن لعبة، منتج، أو فئة..."
          className="w-full pr-16 pl-12 h-14 border-0 bg-transparent focus-visible:ring-0 text-lg placeholder:text-muted-foreground/60"
          style={{
            borderRadius: isExpanded ? '24px 24px 0 0' : '28px',
          }}
          onFocus={handleFocus}
        />
        {searchQuery && (
          <button
            onClick={clearSearch}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-all p-2 rounded-full hover:bg-destructive/10 hover:text-destructive"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Expanded Panel */}
      {isExpanded && (
        <div 
          className="absolute top-full left-0 right-0 bg-card border-2 border-t-0 border-primary/30 shadow-2xl z-50 overflow-hidden animate-fade-in"
          style={{ borderRadius: '0 0 24px 24px' }}
        >
          {/* Filter Options */}
          <div className="p-4 border-b border-border/50 bg-muted/30">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-muted-foreground">
                <SlidersHorizontal size={18} />
                <span className="text-sm font-medium">ترتيب حسب:</span>
              </div>
              <div className="flex gap-2 flex-1 flex-wrap">
                <Button
                  variant={sortBy === 'name' ? 'default' : 'ghost'}
                  size="sm"
                  className={`h-9 text-sm px-4 rounded-full transition-all ${
                    sortBy === 'name' ? 'shadow-md' : 'hover:bg-primary/10'
                  }`}
                  onClick={() => setSortBy('name')}
                >
                  الاسم
                </Button>
                <Button
                  variant={sortBy === 'price-asc' ? 'default' : 'ghost'}
                  size="sm"
                  className={`h-9 text-sm px-4 rounded-full transition-all ${
                    sortBy === 'price-asc' ? 'shadow-md' : 'hover:bg-primary/10'
                  }`}
                  onClick={() => setSortBy('price-asc')}
                >
                  الأقل سعراً
                </Button>
                <Button
                  variant={sortBy === 'price-desc' ? 'default' : 'ghost'}
                  size="sm"
                  className={`h-9 text-sm px-4 rounded-full transition-all ${
                    sortBy === 'price-desc' ? 'shadow-md' : 'hover:bg-primary/10'
                  }`}
                  onClick={() => setSortBy('price-desc')}
                >
                  الأعلى سعراً
                </Button>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="max-h-80 overflow-y-auto">
            {suggestions.length > 0 ? (
              suggestions.map((product, index) => (
                <button
                  key={product.id}
                  onClick={() => handleSelect(product)}
                  className="w-full flex items-center gap-4 p-4 hover:bg-primary/5 transition-all text-right border-b border-border/30 last:border-0 group"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="relative">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-16 h-16 object-cover rounded-xl border border-border/50 group-hover:border-primary/30 transition-all group-hover:scale-105"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">{product.name}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{product.category}</p>
                  </div>
                  <div className="text-left">
                    <span className="text-primary font-bold whitespace-nowrap text-lg">
                      {product.price.toLocaleString()}
                    </span>
                    <span className="text-xs text-muted-foreground block">د.ع</span>
                  </div>
                </button>
              ))
            ) : (
              <div className="p-10 text-center">
                <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Cloud size={32} className="text-muted-foreground/50" />
                </div>
                <p className="text-muted-foreground font-medium">
                  {searchQuery ? 'لا توجد نتائج للبحث' : 'ابدأ بالكتابة للبحث عن المنتجات'}
                </p>
                {searchQuery && (
                  <p className="text-sm text-muted-foreground/70 mt-1">جرب كلمات بحث مختلفة</p>
                )}
              </div>
            )}
          </div>

          {/* Results count */}
          {suggestions.length > 0 && (
            <div className="p-3 bg-muted/30 border-t border-border/30 text-center">
              <span className="text-sm text-muted-foreground">
                عرض {suggestions.length} من النتائج
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SmartSearch;
