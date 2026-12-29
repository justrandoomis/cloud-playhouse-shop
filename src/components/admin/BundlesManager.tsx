import { useMemo, useState } from 'react';
import { Package2, Plus, Pencil, Trash2, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useBundles } from '@/hooks/useBundles';
import { Bundle, Product } from '@/types';
import VariantImageUploader from '@/components/VariantImageUploader';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
}

const empty = (): Omit<Bundle, 'id'> => ({
  title: '',
  imageUrl: '',
  bundlePrice: 0,
  productIds: [],
  sortOrder: 0,
  isActive: true,
});

const BundleFormDialog = ({ open, onClose, products, onSave, initial }: {
  open: boolean; onClose: () => void; products: Product[];
  onSave: (data: Omit<Bundle, 'id'>) => Promise<void>;
  initial?: Bundle;
}) => {
  const [form, setForm] = useState<Omit<Bundle, 'id'>>(initial ?? empty());
  const [search, setSearch] = useState('');

  const filtered = useMemo(
    () => products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())),
    [products, search]
  );

  const toggleProduct = (id: string) => {
    setForm(f => {
      const has = f.productIds.includes(id);
      if (has) return { ...f, productIds: f.productIds.filter(x => x !== id) };
      if (f.productIds.length >= 5) return f;
      return { ...f, productIds: [...f.productIds, id] };
    });
  };

  const valid = form.title.trim() && form.imageUrl && form.bundlePrice > 0 && form.productIds.length >= 2;
  const originalTotal = form.productIds.reduce((s, id) => s + (products.find(p => p.id === id)?.price || 0), 0);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-lg max-h-[90vh] overflow-y-auto" style={{ borderRadius: 25 }}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package2 size={20} className="text-primary" />
            {initial ? 'تعديل بندل' : 'إضافة بندل جديد'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label>عنوان البندل *</Label>
            <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="بندل العائلة الذكي" />
          </div>

          <div>
            <Label>صورة البندل *</Label>
            <VariantImageUploader imageUrl={form.imageUrl} onImageChange={(url) => setForm({ ...form, imageUrl: url })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>سعر البندل (د.ع) *</Label>
              <Input type="number" min={0} value={form.bundlePrice || ''}
                onChange={e => setForm({ ...form, bundlePrice: Number(e.target.value) || 0 })} />
            </div>
            <div>
              <Label>الترتيب</Label>
              <Input type="number" value={form.sortOrder}
                onChange={e => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label>نشط</Label>
            <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>المنتجات (2-5) — مختار: {form.productIds.length}</Label>
              {originalTotal > 0 && (
                <span className="text-xs text-muted-foreground">
                  الأصلي: {originalTotal.toLocaleString()} د.ع
                </span>
              )}
            </div>
            <Input placeholder="بحث عن منتج..." value={search} onChange={e => setSearch(e.target.value)} className="mb-2" />
            <ScrollArea className="h-64 border rounded-lg p-2">
              <div className="space-y-1">
                {filtered.map(p => {
                  const selected = form.productIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProduct(p.id)}
                      className={`w-full flex items-center gap-2 p-2 rounded-lg transition-colors text-right ${selected ? 'bg-primary/15 border border-primary' : 'hover:bg-muted'}`}
                    >
                      <img src={p.image} alt="" className="w-10 h-10 rounded object-cover bg-muted" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.price.toLocaleString()} د.ع</p>
                      </div>
                      {selected && <Check size={16} className="text-primary" />}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button disabled={!valid} onClick={async () => { await onSave(form); onClose(); }}>
            {initial ? 'حفظ' : 'إضافة البندل'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const BundlesManager = ({ open, onOpenChange, products }: Props) => {
  const { bundles, createBundle, updateBundle, deleteBundle } = useBundles(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Bundle | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-2xl max-h-[90vh] overflow-y-auto" style={{ borderRadius: 25 }}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package2 size={20} className="text-primary" />
            إدارة البندلات
          </DialogTitle>
        </DialogHeader>

        <div className="flex justify-end mb-3">
          <Button onClick={() => { setEditing(null); setFormOpen(true); }} className="gap-2">
            <Plus size={16} /> إضافة بندل
          </Button>
        </div>

        <div className="space-y-2">
          {bundles.length === 0 && (
            <p className="text-center text-muted-foreground py-8">لا توجد بندلات. أضف بندلاً جديداً.</p>
          )}
          {bundles.map(b => {
            const original = b.productIds.reduce((s, id) => s + (products.find(p => p.id === id)?.price || 0), 0);
            const savings = Math.max(0, original - b.bundlePrice);
            return (
              <div key={b.id} className="flex items-center gap-3 p-2 border rounded-xl">
                <img src={b.imageUrl || '/logo.png'} alt={b.title} className="w-14 h-14 rounded-lg object-cover bg-muted" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold truncate">{b.title}</p>
                    {!b.isActive && <Badge variant="outline" className="text-xs">معطّل</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {b.productIds.length} منتجات · {b.bundlePrice.toLocaleString()} د.ع
                    {savings > 0 && ` · توفير ${savings.toLocaleString()}`}
                  </p>
                </div>
                <Button size="icon" variant="ghost" onClick={() => { setEditing(b); setFormOpen(true); }}>
                  <Pencil size={16} />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => { if (confirm('حذف البندل؟')) deleteBundle(b.id); }}>
                  <Trash2 size={16} className="text-destructive" />
                </Button>
              </div>
            );
          })}
        </div>

        {formOpen && (
          <BundleFormDialog
            open={formOpen}
            onClose={() => setFormOpen(false)}
            products={products}
            initial={editing || undefined}
            onSave={async (data) => {
              if (editing) await updateBundle(editing.id, data);
              else await createBundle(data);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BundlesManager;
