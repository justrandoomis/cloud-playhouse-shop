import { useState, useEffect } from 'react';
import { Plus, Trash2, Loader2, Megaphone } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import type { OrderExtraCost } from '@/types';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  initial: OrderExtraCost[];
  onSave: (orderId: string, items: OrderExtraCost[]) => Promise<boolean | void>;
};

const genId = () => `ec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export const OrderExtraCostsDialog = ({ open, onOpenChange, orderId, initial, onSave }: Props) => {
  const [items, setItems] = useState<OrderExtraCost[]>(initial);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setItems(initial?.length ? initial : []);
  }, [open, initial]);

  const update = (id: string, patch: Partial<OrderExtraCost>) =>
    setItems(prev => prev.map(it => (it.id === id ? { ...it, ...patch } : it)));

  const addBlank = () =>
    setItems(prev => [...prev, { id: genId(), label: '', amount: 0 }]);

  const remove = (id: string) => setItems(prev => prev.filter(it => it.id !== id));

  const handleSave = async () => {
    const cleaned = items
      .map(it => ({ ...it, label: (it.label || '').trim().slice(0, 200), amount: Math.max(0, Number(it.amount) || 0) }))
      .filter(it => it.label.length > 0 || it.amount > 0);

    // require label for any non-zero item
    const invalid = cleaned.find(it => it.amount > 0 && !it.label);
    if (invalid) {
      toast({ title: 'أكمل البيانات', description: 'كل بند يحتاج وصف', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const ok = await onSave(orderId, cleaned);
      if (ok !== false) {
        toast({ title: 'تم الحفظ', description: 'تم تحديث التكاليف الإضافية' });
        onOpenChange(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const total = items.reduce((s, it) => s + (Number(it.amount) || 0), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-md" style={{ borderRadius: '24px' }}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Megaphone size={18} className="text-warning" />
            تكاليف ترويج / إضافية
          </DialogTitle>
          <p className="text-xs text-muted-foreground">طلب: {orderId}</p>
        </DialogHeader>

        <div className="space-y-2 max-h-[50vh] overflow-y-auto">
          {items.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">لا توجد بنود. أضف بنداً للبدء.</p>
          )}
          {items.map((it) => (
            <div key={it.id} className="flex gap-2 items-center">
              <Input
                placeholder="الوصف (ترويج، تغليف، هدية...)"
                value={it.label}
                maxLength={200}
                onChange={(e) => update(it.id, { label: e.target.value })}
                className="flex-1 h-9"
                style={{ borderRadius: '12px' }}
              />
              <Input
                type="number"
                placeholder="0"
                value={it.amount}
                min={0}
                onChange={(e) => update(it.id, { amount: Number(e.target.value) || 0 })}
                className="w-28 h-9 text-right"
                style={{ borderRadius: '12px' }}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 text-destructive"
                onClick={() => remove(it.id)}
              >
                <Trash2 size={16} />
              </Button>
            </div>
          ))}
        </div>

        <Button
          variant="outline"
          className="w-full gap-2"
          onClick={addBlank}
          style={{ borderRadius: '14px' }}
        >
          <Plus size={16} /> إضافة بند
        </Button>

        <div className="flex items-center justify-between px-2 py-2 rounded-xl bg-secondary/50">
          <span className="text-sm text-muted-foreground">المجموع</span>
          <span className="font-bold text-destructive">-{total.toLocaleString()} د.ع</span>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving} style={{ borderRadius: '14px' }}>
            إلغاء
          </Button>
          <Button onClick={handleSave} disabled={saving} style={{ borderRadius: '14px' }}>
            {saving && <Loader2 size={14} className="animate-spin mr-1" />}
            حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default OrderExtraCostsDialog;
