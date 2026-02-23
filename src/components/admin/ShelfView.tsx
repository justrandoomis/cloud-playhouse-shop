import { useMemo, useState } from 'react';
import { Package, MapPin, Search, Box, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Product } from '@/types';

interface ShelfViewProps {
  products: Product[];
}

const ShelfView = ({ products }: ShelfViewProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedShelves, setExpandedShelves] = useState<Set<string>>(new Set());

  const shelves = useMemo(() => {
    const shelfMap: Record<string, Product[]> = {};
    const noShelf: Product[] = [];

    products.forEach((p: any) => {
      const code = p.shelfCode?.trim();
      if (code) {
        if (!shelfMap[code]) shelfMap[code] = [];
        shelfMap[code].push(p);
      } else {
        noShelf.push(p);
      }
    });

    const sorted = Object.entries(shelfMap)
      .sort(([a], [b]) => a.localeCompare(b, 'ar'))
      .map(([code, items]) => ({ code, items }));

    if (noShelf.length > 0) {
      sorted.push({ code: '__none__', items: noShelf });
    }

    return sorted;
  }, [products]);

  const filtered = useMemo(() => {
    if (!searchQuery) return shelves;
    const q = searchQuery.toLowerCase();
    return shelves
      .map((shelf) => ({
        ...shelf,
        items: shelf.items.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            shelf.code.toLowerCase().includes(q) ||
            (p as any).barcode?.toLowerCase().includes(q)
        ),
      }))
      .filter((s) => s.items.length > 0);
  }, [shelves, searchQuery]);

  const toggleShelf = (code: string) => {
    setExpandedShelves((prev) => {
      const next = new Set(prev);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });
  };

  const totalProducts = products.length;
  const assignedProducts = products.filter((p: any) => p.shelfCode?.trim()).length;
  const totalShelves = shelves.filter((s) => s.code !== '__none__').length;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card style={{ borderRadius: '16px' }} className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 text-center">
            <MapPin size={20} className="mx-auto mb-1 text-primary" />
            <p className="text-2xl font-bold text-primary">{totalShelves}</p>
            <p className="text-xs text-muted-foreground">رف</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '16px' }} className="bg-green-500/5 border-green-500/20">
          <CardContent className="p-4 text-center">
            <Package size={20} className="mx-auto mb-1 text-green-600" />
            <p className="text-2xl font-bold text-green-600">{assignedProducts}</p>
            <p className="text-xs text-muted-foreground">منتج مصنف</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '16px' }} className="bg-orange-500/5 border-orange-500/20">
          <CardContent className="p-4 text-center">
            <Box size={20} className="mx-auto mb-1 text-orange-500" />
            <p className="text-2xl font-bold text-orange-500">{totalProducts - assignedProducts}</p>
            <p className="text-xs text-muted-foreground">بدون رف</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="بحث بالمنتج أو رمز الرف..."
          className="pr-10"
          style={{ borderRadius: '15px' }}
        />
      </div>

      {/* Shelves */}
      <div className="space-y-3">
        {filtered.map((shelf) => {
          const isExpanded = expandedShelves.has(shelf.code);
          const isNone = shelf.code === '__none__';
          const totalStock = shelf.items.reduce((s, p) => s + (p.stock || 0), 0);
          const lowStock = shelf.items.filter((p) => (p.stock || 0) <= 3).length;

          return (
            <Collapsible
              key={shelf.code}
              open={isExpanded}
              onOpenChange={() => toggleShelf(shelf.code)}
            >
              <Card style={{ borderRadius: '18px' }} className={isNone ? 'border-dashed border-orange-300' : ''}>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-muted/30 transition-colors py-3 px-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2 ${isNone ? 'bg-orange-100 dark:bg-orange-900/30' : 'bg-primary/10'}`}
                          style={{ borderRadius: '12px' }}
                        >
                          <MapPin size={18} className={isNone ? 'text-orange-500' : 'text-primary'} />
                        </div>
                        <div>
                          <CardTitle className="text-base">
                            {isNone ? 'بدون رف' : `رف ${shelf.code}`}
                          </CardTitle>
                          <p className="text-xs text-muted-foreground">
                            {shelf.items.length} منتج · مخزون: {totalStock}
                            {lowStock > 0 && (
                              <span className="text-destructive mr-1">· {lowStock} منخفض</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{shelf.items.length}</Badge>
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="pt-0 pb-3 px-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {shelf.items.map((product: any) => (
                        <div
                          key={product.id}
                          className="flex items-center gap-3 p-2 bg-muted/40 hover:bg-muted/60 transition-colors"
                          style={{ borderRadius: '12px' }}
                        >
                          <img
                            src={product.image || '/placeholder.svg'}
                            alt={product.name}
                            className="w-10 h-10 object-cover rounded-lg shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{product.name}</p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{product.price?.toLocaleString()} د.ع</span>
                              <span>·</span>
                              <span
                                className={
                                  (product.stock || 0) <= 3
                                    ? 'text-destructive font-medium'
                                    : ''
                                }
                              >
                                مخزون: {product.stock || 0}
                              </span>
                            </div>
                          </div>
                          {product.isHidden && (
                            <Badge variant="outline" className="text-[10px] shrink-0">مخفي</Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <MapPin size={48} className="mx-auto mb-4 opacity-50" />
            <p>لا توجد أرفف مطابقة</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShelfView;
