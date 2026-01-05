import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Cloud, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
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
    <div ref={containerRef} className="relative flex-1 max-w-md">
      {/* Search Input */}
      <div 
        className={`relative transition-all duration-300 ${
          isExpanded ? 'bg-card shadow-lg' : ''
        }`}
        style={{
          borderRadius: isExpanded ? '20px 20px 0 0' : '50% 50% 50% 50% / 40% 40% 40% 40%',
        }}
      >
        <Search 
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" 
          size={18} 
        />
        <Input
          ref={inputRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث عن لعبة..."
          className={`pr-10 pl-10 h-10 border-0 bg-transparent focus-visible:ring-0 ${
            isExpanded ? 'border-b border-border' : 'bg-secondary'
          }`}
          style={{
            borderRadius: isExpanded ? '20px 20px 0 0' : '50% 50% 50% 50% / 40% 40% 40% 40%',
          }}
          onFocus={handleFocus}
        />
        {searchQuery && (
          <button
            onClick={clearSearch}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Expanded Panel */}
      {isExpanded && (
        <div 
          className="absolute top-full left-0 right-0 bg-card border border-t-0 border-border shadow-lg z-50 overflow-hidden animate-fade-in"
          style={{ borderRadius: '0 0 20px 20px' }}
        >
          {/* Filter Options */}
          <div className="p-3 border-b border-border flex items-center gap-2">
            <SlidersHorizontal size={14} className="text-muted-foreground" />
            <span className="text-xs text-muted-foreground">ترتيب:</span>
            <div className="flex gap-1 flex-1">
              <Button
                variant={sortBy === 'name' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 text-xs px-2"
                onClick={() => setSortBy('name')}
                style={{ borderRadius: '10px' }}
              >
                الاسم
              </Button>
              <Button
                variant={sortBy === 'price-asc' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 text-xs px-2"
                onClick={() => setSortBy('price-asc')}
                style={{ borderRadius: '10px' }}
              >
                الأقل سعراً
              </Button>
              <Button
                variant={sortBy === 'price-desc' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 text-xs px-2"
                onClick={() => setSortBy('price-desc')}
                style={{ borderRadius: '10px' }}
              >
                الأعلى سعراً
              </Button>
            </div>
          </div>

          {/* Results */}
          <div className="max-h-64 overflow-y-auto">
            {suggestions.length > 0 ? (
              suggestions.map((product) => (
                <button
                  key={product.id}
                  onClick={() => handleSelect(product)}
                  className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors text-right"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-12 h-12 object-cover"
                    style={{ borderRadius: '12px' }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{product.name}</p>
                    <p className="text-sm text-muted-foreground">{product.category}</p>
                  </div>
                  <span className="text-primary font-bold whitespace-nowrap">
                    {product.price.toLocaleString()} د.ع
                  </span>
                </button>
              ))
            ) : (
              <div className="p-6 text-center">
                <Cloud size={32} className="text-muted-foreground mx-auto mb-2 opacity-50" />
                <p className="text-muted-foreground text-sm">
                  {searchQuery ? 'لا توجد نتائج' : 'ابدأ بالكتابة للبحث'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartSearch;
