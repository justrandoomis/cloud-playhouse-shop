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

  useEffect(() => {
    if (isExpanded && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isExpanded]);

  const handleSelect = (product: Product) => {
    // Close search first, then navigate
    setIsExpanded(false);
    // Small delay to allow animation before navigation
    setTimeout(() => {
      onSelectProduct?.(product);
    }, 100);
  };

  const clearSearch = () => {
    setSearchQuery('');
    inputRef.current?.focus();
  };

  const handleClose = () => {
    setIsExpanded(false);
    // Only clear search when closing without selecting
    if (!searchQuery.trim()) {
      setSearchQuery('');
    }
  };

  const toggleSearch = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Collapsed Search Button */}
      <button
        onClick={toggleSearch}
        className={`
          flex items-center gap-2 sm:gap-3 transition-all duration-300 ease-out
          ${isExpanded 
            ? 'w-full max-w-2xl opacity-0 pointer-events-none absolute' 
            : 'bg-card/90 backdrop-blur-sm border border-border/50 shadow-lg hover:shadow-xl hover:border-primary/30 hover:bg-card px-3 sm:px-5 py-2 sm:py-3 rounded-full cursor-pointer group'
          }
        `}
      >
        <div className="bg-primary/10 p-1.5 sm:p-2 rounded-full group-hover:bg-primary/20 transition-colors shrink-0">
          <Search className="text-primary" size={16} />
        </div>
        <span className="text-muted-foreground group-hover:text-foreground transition-colors text-xs sm:text-sm font-medium whitespace-nowrap">
          بحث...
        </span>
      </button>

      {/* Expanded Search Panel - Slides down from header */}
      <div 
        className={`
          fixed left-0 right-0 z-50 transition-all duration-400 ease-out
          ${isExpanded 
            ? 'opacity-100' 
            : 'opacity-0 pointer-events-none'
          }
        `}
        style={{
          top: '72px',
        }}
      >
        {/* Backdrop */}
        <div 
          className={`
            fixed inset-0 bg-background/60 backdrop-blur-sm transition-opacity duration-300
            ${isExpanded ? 'opacity-100' : 'opacity-0'}
          `}
          style={{ top: '72px' }}
          onClick={handleClose}
        />
        
        {/* Search Container - Expands from top */}
        <div 
          className={`
            relative mx-auto w-full max-w-2xl bg-card shadow-2xl border-b border-border/50 overflow-hidden
            transition-all duration-400 ease-out transform origin-top
            ${isExpanded ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'}
          `}
          style={{ borderRadius: '0 0 25px 25px' }}
        >
          {/* Search Header */}
          <div className="relative border-b border-border/30">
            <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-primary/10 p-2 rounded-full">
              <Search className="text-primary" size={20} />
            </div>
            <Input
              ref={inputRef}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن منتج..."
              className="w-full pr-14 pl-12 h-14 border-0 bg-transparent focus-visible:ring-0 text-base placeholder:text-muted-foreground/60"
            />
            <button
              onClick={handleClose}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-all p-2 rounded-full hover:bg-muted"
            >
              <X size={20} />
            </button>
          </div>

          {/* Filter Options */}
          <div 
            className={`
              p-4 border-b border-border/30 bg-muted/20
              transition-all duration-300 delay-100
              ${isExpanded ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
            `}
          >
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-muted-foreground">
                <SlidersHorizontal size={18} />
                <span className="text-sm font-medium">ترتيب:</span>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant={sortBy === 'name' ? 'default' : 'ghost'}
                  size="sm"
                  className={`h-8 text-sm px-4 rounded-full transition-all ${
                    sortBy === 'name' ? 'shadow-md' : 'hover:bg-primary/10'
                  }`}
                  onClick={() => setSortBy('name')}
                >
                  الاسم
                </Button>
                <Button
                  variant={sortBy === 'price-asc' ? 'default' : 'ghost'}
                  size="sm"
                  className={`h-8 text-sm px-4 rounded-full transition-all ${
                    sortBy === 'price-asc' ? 'shadow-md' : 'hover:bg-primary/10'
                  }`}
                  onClick={() => setSortBy('price-asc')}
                >
                  الأقل سعراً
                </Button>
                <Button
                  variant={sortBy === 'price-desc' ? 'default' : 'ghost'}
                  size="sm"
                  className={`h-8 text-sm px-4 rounded-full transition-all ${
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
          <div 
            className={`
              max-h-[50vh] overflow-y-auto
              transition-all duration-300 delay-150
              ${isExpanded ? 'opacity-100' : 'opacity-0'}
            `}
          >
            {suggestions.length > 0 ? (
              suggestions.map((product, index) => (
                <button
                  key={product.id}
                  onClick={() => handleSelect(product)}
                  className={`
                    w-full flex items-center gap-4 p-4 hover:bg-primary/5 transition-all text-right border-b border-border/20 last:border-0 group
                    ${isExpanded ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}
                  `}
                  style={{ 
                    transitionDelay: isExpanded ? `${200 + index * 50}ms` : '0ms',
                    transitionDuration: '300ms'
                  }}
                >
                  <div className="relative">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-14 h-14 object-cover rounded-xl border border-border/50 group-hover:border-primary/30 transition-all group-hover:scale-105"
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
                  {searchQuery ? 'لا توجد نتائج للبحث' : 'ابدأ بالكتابة للبحث'}
                </p>
                {searchQuery && (
                  <p className="text-sm text-muted-foreground/70 mt-1">جرب كلمات بحث مختلفة</p>
                )}
              </div>
            )}
          </div>

          {/* Results count */}
          {suggestions.length > 0 && (
            <div className="p-3 bg-muted/20 border-t border-border/20 text-center">
              <span className="text-sm text-muted-foreground">
                عرض {suggestions.length} من النتائج
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SmartSearch;
