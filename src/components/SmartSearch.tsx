import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Cloud } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useStore } from '@/context/StoreContext';
import { Product } from '@/types';

interface SmartSearchProps {
  onSelectProduct?: (product: Product) => void;
}

const SmartSearch: React.FC<SmartSearchProps> = ({ onSelectProduct }) => {
  const { products, searchQuery, setSearchQuery } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = products.filter(
        (product) =>
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setSuggestions(filtered.slice(0, 5));
      setIsOpen(true);
    } else {
      setSuggestions([]);
      setIsOpen(false);
    }
  }, [searchQuery, products]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (product: Product) => {
    setSearchQuery('');
    setIsOpen(false);
    onSelectProduct?.(product);
  };

  const clearSearch = () => {
    setSearchQuery('');
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md">
      <div className="relative">
        <Search 
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" 
          size={18} 
        />
        <Input
          ref={inputRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث عن لعبة..."
          className="pr-10 pl-10 h-10"
          style={{
            borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
          }}
          onFocus={() => suggestions.length > 0 && setIsOpen(true)}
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

      {/* Suggestions Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div 
          className="absolute top-full mt-2 w-full bg-card border border-border shadow-lg z-50 overflow-hidden animate-fade-in"
          style={{ borderRadius: '20px' }}
        >
          {suggestions.map((product) => (
            <button
              key={product.id}
              onClick={() => handleSelect(product)}
              className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors text-right"
            >
              <img
                src={product.image}
                alt={product.name}
                className="w-12 h-12 object-cover"
                style={{ borderRadius: '15px' }}
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">{product.name}</p>
                <p className="text-sm text-muted-foreground">{product.category}</p>
              </div>
              <span className="text-primary font-bold whitespace-nowrap">
                {product.price.toLocaleString()} د.ع
              </span>
            </button>
          ))}
        </div>
      )}

      {/* No results */}
      {isOpen && searchQuery && suggestions.length === 0 && (
        <div 
          className="absolute top-full mt-2 w-full bg-card border border-border shadow-lg z-50 p-6 text-center animate-fade-in"
          style={{ borderRadius: '20px' }}
        >
          <Cloud size={32} className="text-muted-foreground mx-auto mb-2 opacity-50" />
          <p className="text-muted-foreground">لا توجد نتائج</p>
        </div>
      )}
    </div>
  );
};

export default SmartSearch;