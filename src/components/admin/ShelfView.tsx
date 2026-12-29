import { useMemo, useState } from 'react';
import { Package, MapPin, Search, Box, ChevronDown, ChevronUp, Plus, Pencil, Trash2, X, Check, AlertTriangle, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Product } from '@/types';
import { supabase } from '@/integrations/supabase/client';

interface ShelfViewProps {
  products: Product[];
  onProductsUpdated?: () => void;
}

const ShelfView = ({ products, onProductsUpdated }: ShelfViewProps) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedShelves, setExpandedShelves] = useState<Set<string>>(new Set());
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newShelfCode, setNewShelfCode] = useState('');
  const [editingShelf, setEditingShelf] = useState<string | null>(null);
  const [editShelfCode, setEditShelfCode] = useState('');
  const [saving, setSaving] = useState(false);

  const shelves = useMemo(() => {
    const shelfMap: Record<string, Product[]> = Object.create(null);
    const noShelf: Product[] = [];

    products.forEach((p) => {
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

  const shelfCodes = useMemo(() => shelves.filter(s => s.code !== '__none__').map(s => s.code), [shelves]);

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
            p.barcode?.toLowerCase().includes(q)
        ),
      }))
      .filter((s) => s.items.length > 0);
  }, [shelves, searchQuery]);

  const toggleShelf = (code: string) => {
    setExpandedShelves((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleAddShelf = async () => {
    const code = newShelfCode.trim().toUpperCase();
    if (!code) {
      toast({ title: 'خطأ', description: 'يرجى إدخال رمز الرف', variant: 'destructive' });
      return;
    }
    if (shelfCodes.includes(code)) {
      toast({ title: 'خطأ', description: 'رمز الرف موجود بالفعل', variant: 'destructive' });
      return;
    }
    // We create a shelf by assigning a placeholder - but shelves are derived from products
    // So we just add it to state and show it as empty
    toast({ title: 'تم إنشاء الرف', description: `رف ${code} جاهز لإضافة المنتجات` });
    setNewShelfCode('');
    setShowAddDialog(false);
    // Save it as a product shelf_code update for a "virtual" shelf
    // Actually we store shelf codes in localStorage as virtual empty shelves
    const stored = JSON.parse(localStorage.getItem('virtual_shelves') || '[]');
    if (!stored.includes(code)) {
      stored.push(code);
      localStorage.setItem('virtual_shelves', JSON.stringify(stored));
    }
  };

  // Include virtual shelves (empty ones created by admin)
  const virtualShelves = useMemo(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('virtual_shelves') || '[]') as string[];
      return stored.filter(s => !shelfCodes.includes(s));
    } catch { return []; }
  }, [shelfCodes]);

  const allShelves = useMemo(() => {
    const result = [...filtered];
    // Add virtual empty shelves
    for (const code of virtualShelves) {
      if (!searchQuery || code.toLowerCase().includes(searchQuery.toLowerCase())) {
        // Insert before __none__
        const noneIndex = result.findIndex(s => s.code === '__none__');
        if (noneIndex >= 0) {
          result.splice(noneIndex, 0, { code, items: [] });
        } else {
          result.push({ code, items: [] });
        }
      }
    }
    return result;
  }, [filtered, virtualShelves, searchQuery]);

  const handleRenameShelf = async (oldCode: string) => {
    const newCode = editShelfCode.trim().toUpperCase();
    if (!newCode || newCode === oldCode) {
      setEditingShelf(null);
      return;
    }
    if (shelfCodes.includes(newCode) || virtualShelves.includes(newCode)) {
      toast({ title: 'خطأ', description: 'رمز الرف موجود بالفعل', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      // Update all products with old shelf code
      const productsToUpdate = products.filter((p) => p.shelfCode?.trim() === oldCode);
      if (productsToUpdate.length > 0) {
        const { error } = await supabase
          .from('products')
          .update({ shelf_code: newCode })
          .eq('shelf_code', oldCode);
        if (error) throw error;
      }

      // Update virtual shelves
      const stored = JSON.parse(localStorage.getItem('virtual_shelves') || '[]') as string[];
      const updated = stored.map(s => s === oldCode ? newCode : s);
      localStorage.setItem('virtual_shelves', JSON.stringify(updated));

      toast({ title: 'تم تعديل الرف', description: `تم تغيير الرمز من ${oldCode} إلى ${newCode}` });
      onProductsUpdated?.();
    } catch (err) {
      console.error('Error renaming shelf:', err);
      toast({ title: 'خطأ', description: 'فشل في تعديل الرف', variant: 'destructive' });
    } finally {
      setSaving(false);
      setEditingShelf(null);
    }
  };

  const handleDeleteShelf = async (code: string, moveToShelf?: string) => {
    setSaving(true);
    try {
      const productsInShelf = products.filter((p) => p.shelfCode?.trim() === code);
      if (productsInShelf.length > 0) {
        const { error } = await supabase
          .from('products')
          .update({ shelf_code: moveToShelf || null })
          .eq('shelf_code', code);
        if (error) throw error;
      }

      // Remove from virtual shelves
      const stored = JSON.parse(localStorage.getItem('virtual_shelves') || '[]') as string[];
      localStorage.setItem('virtual_shelves', JSON.stringify(stored.filter(s => s !== code)));

      toast({ title: 'تم حذف الرف', description: `تم حذف رف ${code}` });
      onProductsUpdated?.();
    } catch (err) {
      console.error('Error deleting shelf:', err);
      toast({ title: 'خطأ', description: 'فشل في حذف الرف', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const totalProducts = products.length;
  const assignedProducts = products.filter((p) => p.shelfCode?.trim()).length;
  const totalShelvesCount = shelfCodes.length + virtualShelves.length;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card style={{ borderRadius: '16px' }} className="bg-primary/5 border-primary/20">
          <CardContent className="p-3 text-center">
            <MapPin size={18} className="mx-auto mb-1 text-primary" />
            <p className="text-xl font-bold text-primary">{totalShelvesCount}</p>
            <p className="text-[10px] text-muted-foreground">رف</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '16px' }} className="bg-green-500/5 border-green-500/20">
          <CardContent className="p-3 text-center">
            <Package size={18} className="mx-auto mb-1 text-green-600" />
            <p className="text-xl font-bold text-green-600">{assignedProducts}</p>
            <p className="text-[10px] text-muted-foreground">منتج مصنف</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '16px' }} className="bg-orange-500/5 border-orange-500/20">
          <CardContent className="p-3 text-center">
            <Box size={18} className="mx-auto mb-1 text-orange-500" />
            <p className="text-xl font-bold text-orange-500">{totalProducts - assignedProducts}</p>
            <p className="text-[10px] text-muted-foreground">بدون رف</p>
          </CardContent>
        </Card>
      </div>

      {/* Search + Add */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالمنتج أو رمز الرف..."
            className="pr-9 h-10"
            style={{ borderRadius: '14px' }}
          />
        </div>
        <Button onClick={() => setShowAddDialog(true)} className="gap-1.5 shrink-0" style={{ borderRadius: '14px' }}>
          <Plus size={16} />
          رف جديد
        </Button>
      </div>

      {/* Add Shelf Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '20px' }} className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><MapPin size={18} className="text-primary" /> إضافة رف جديد</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>رمز الرف</Label>
              <Input
                value={newShelfCode}
                onChange={(e) => setNewShelfCode(e.target.value.toUpperCase())}
                placeholder="مثال: A1, B2, C3"
                className="mt-1"
                dir="ltr"
                style={{ borderRadius: '12px' }}
                onKeyDown={(e) => e.key === 'Enter' && handleAddShelf()}
              />
              <p className="text-[11px] text-muted-foreground mt-1">يمكنك تعيين المنتجات لهذا الرف لاحقاً من إدارة المنتجات</p>
            </div>
            <Button onClick={handleAddShelf} className="w-full" style={{ borderRadius: '12px' }}>
              <Plus size={16} className="ml-1" />
              إنشاء الرف
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Shelves List */}
      <div className="space-y-2.5">
        {allShelves.map((shelf) => {
          const isExpanded = expandedShelves.has(shelf.code);
          const isNone = shelf.code === '__none__';
          const isEmpty = shelf.items.length === 0;
          const totalStock = shelf.items.reduce((s, p) => s + (p.stock || 0), 0);
          const lowStock = shelf.items.filter((p) => (p.stock || 0) <= 3).length;
          const isEditing = editingShelf === shelf.code;
          const otherShelves = shelfCodes.filter(s => s !== shelf.code);

          return (
            <Collapsible
              key={shelf.code}
              open={isExpanded}
              onOpenChange={() => toggleShelf(shelf.code)}
            >
              <Card
                style={{ borderRadius: '16px' }}
                className={`transition-all ${isNone ? 'border-dashed border-orange-400/40' : isEmpty ? 'border-dashed border-muted-foreground/20' : ''} ${isExpanded ? 'shadow-md' : ''}`}
              >
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-muted/20 transition-colors py-3 px-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 flex items-center justify-center shrink-0 ${
                            isNone ? 'bg-orange-500/10' : isEmpty ? 'bg-muted/40' : 'bg-primary/10'
                          }`}
                          style={{ borderRadius: '12px' }}
                        >
                          <MapPin size={18} className={isNone ? 'text-orange-500' : isEmpty ? 'text-muted-foreground' : 'text-primary'} />
                        </div>
                        <div>
                          {isEditing && !isNone ? (
                            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <Input
                                value={editShelfCode}
                                onChange={(e) => setEditShelfCode(e.target.value.toUpperCase())}
                                className="h-7 w-24 text-sm"
                                dir="ltr"
                                style={{ borderRadius: '8px' }}
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleRenameShelf(shelf.code);
                                  if (e.key === 'Escape') setEditingShelf(null);
                                }}
                              />
                              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleRenameShelf(shelf.code); }} disabled={saving}>
                                <Check size={14} className="text-primary" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setEditingShelf(null); }}>
                                <X size={14} />
                              </Button>
                            </div>
                          ) : (
                            <CardTitle className="text-sm font-bold">
                              {isNone ? 'بدون رف' : `📍 رف ${shelf.code}`}
                              {isEmpty && !isNone && <span className="text-muted-foreground font-normal text-xs mr-1">(فارغ)</span>}
                            </CardTitle>
                          )}
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {shelf.items.length} منتج
                            {!isEmpty && <> · مخزون: {totalStock}</>}
                            {lowStock > 0 && <span className="text-destructive mr-1"> · {lowStock} منخفض</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!isNone && !isEditing && (
                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingShelf(shelf.code);
                                setEditShelfCode(shelf.code);
                              }}
                            >
                              <Pencil size={12} className="text-muted-foreground" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => e.stopPropagation()}>
                                  <Trash2 size={12} className="text-destructive/70" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent style={{ borderRadius: '20px' }} onClick={(e) => e.stopPropagation()}>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>حذف رف {shelf.code}</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    {shelf.items.length > 0
                                      ? `سيتم إزالة ${shelf.items.length} منتج من هذا الرف. يمكنك نقلها لرف آخر.`
                                      : 'هل أنت متأكد من حذف هذا الرف؟'
                                    }
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                {shelf.items.length > 0 && otherShelves.length > 0 && (
                                  <div className="py-2">
                                    <Label className="text-xs">نقل المنتجات إلى رف آخر (اختياري)</Label>
                                    <Select onValueChange={(val) => handleDeleteShelf(shelf.code, val)}>
                                      <SelectTrigger className="mt-1" style={{ borderRadius: '12px' }}>
                                        <SelectValue placeholder="اختر رف للنقل" />
                                      </SelectTrigger>
                                      <SelectContent style={{ borderRadius: '12px' }}>
                                        {otherShelves.map(s => (
                                          <SelectItem key={s} value={s}>رف {s}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                )}
                                <AlertDialogFooter>
                                  <AlertDialogCancel style={{ borderRadius: '10px' }}>إلغاء</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteShelf(shelf.code)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    style={{ borderRadius: '10px' }}
                                  >
                                    حذف بدون نقل
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        )}
                        <Badge variant={isEmpty ? 'outline' : 'secondary'} className="text-xs">{shelf.items.length}</Badge>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </div>
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="pt-0 pb-3 px-4">
                    {isEmpty ? (
                      <div className="text-center py-6 text-muted-foreground">
                        <Box size={28} className="mx-auto mb-2 opacity-30" />
                        <p className="text-xs">لا توجد منتجات في هذا الرف</p>
                        <p className="text-[10px] mt-0.5">يمكنك تعيين منتجات من صفحة إدارة المنتجات</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {shelf.items.map((product) => (
                          <div
                            key={product.id}
                            className="flex items-center gap-3 p-2.5 bg-muted/30 hover:bg-muted/50 transition-colors"
                            style={{ borderRadius: '12px' }}
                          >
                            <img
                              src={product.image || '/logo.png'}
                              alt={product.name}
                              className="w-10 h-10 object-cover shrink-0"
                              style={{ borderRadius: '8px' }}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{product.name}</p>
                              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                <span>{product.price?.toLocaleString()} د.ع</span>
                                <span>·</span>
                                <span className={(product.stock || 0) <= 3 ? 'text-destructive font-semibold' : ''}>
                                  {(product.stock || 0) === 0 ? 'نفد' : `${product.stock}`}
                                </span>
                              </div>
                            </div>
                            {(product.stock || 0) <= 3 && (
                              <AlertTriangle size={14} className="text-destructive/60 shrink-0" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          );
        })}

        {allShelves.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <MapPin size={40} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">لا توجد أرفف</p>
            <p className="text-xs mt-1">اضغط "رف جديد" لإنشاء أول رف</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShelfView;
