import { useState } from 'react';
import { Clock, Loader2, Search, Copy, Trash2, Phone, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useAdminPreorders } from '@/hooks/usePreorders';
import { Preorder, PreorderStatus, PREORDER_STATUS_LABELS, PREORDER_STATUS_COLORS } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const STATUS_OPTIONS: PreorderStatus[] = ['new', 'awaiting_stock', 'available', 'shipped', 'completed', 'cancelled'];

const Preorders = () => {
  const { preorders, loading, updateStatus, remove } = useAdminPreorders();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PreorderStatus | 'all'>('all');
  const [selected, setSelected] = useState<Preorder | null>(null);
  const [adminNotes, setAdminNotes] = useState('');

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'تم النسخ', description: text, duration: 1200 });
  };

  const filtered = preorders.filter(p => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.orderNumber.toLowerCase().includes(q) ||
      p.customerName.toLowerCase().includes(q) ||
      p.customerPhone.includes(q) ||
      (p.productSnapshot?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="admin-heading flex items-center gap-2">
        <Clock className="text-warning" size={24} />
        <h1 className="text-xl font-bold">الطلبات المسبقة</h1>
        <span className="text-sm text-muted-foreground">({filtered.length})</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="بحث برقم الطلب، الاسم، الهاتف، أو المنتج" placeholder="بحث برقم الطلب، الاسم، الهاتف، أو المنتج"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pr-9"
            style={{ borderRadius: 12 }}
          />
        </div>
        <Select value={statusFilter} onValueChange={v => setStatusFilter(STATUS_OPTIONS.find(status => status === v) ?? 'all')}>
          <SelectTrigger className="w-full sm:w-52" style={{ borderRadius: 12 }}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="z-[200]">
            <SelectItem value="all">جميع الحالات</SelectItem>
            {STATUS_OPTIONS.map(s => (
              <SelectItem key={s} value={s}>{PREORDER_STATUS_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : filtered.length === 0 ? (
        <div className="admin-empty text-center py-12 text-muted-foreground">
          <Clock size={48} className="mx-auto mb-3 opacity-40" />
          لا توجد طلبات مسبقة
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map(p => (
            <Card key={p.id} style={{ borderRadius: 16 }} className="overflow-hidden">
              <CardContent className="p-3 sm:p-4">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm">#{p.orderNumber}</span>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${PREORDER_STATUS_COLORS[p.status]}`}>
                      {PREORDER_STATUS_LABELS[p.status]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(p.createdAt, 'dd/MM/yyyy HH:mm', { locale: ar })}
                    </span>
                  </div>
                  <span className="font-bold text-primary">{p.totalPrice.toLocaleString()} د.ع</span>
                </div>

                <div className="flex gap-3 mb-3">
                  <img
                    src={p.productSnapshot?.image || '/logo.png'}
                    alt=""
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0 text-sm">
                    <p className="font-semibold line-clamp-2">{p.productSnapshot?.name || '-'}</p>
                    {p.productSnapshot?.variant?.name && (
                      <p className="text-xs text-muted-foreground">{p.productSnapshot.variant.name}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">الكمية: {p.quantity} × {p.unitPrice.toLocaleString()} د.ع</p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2 text-sm mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => copy(p.customerName)}><Copy size={12} /></Button>
                    <span className="truncate">{p.customerName}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => copy(p.customerPhone)}><Copy size={12} /></Button>
                    <Phone size={12} /> <span dir="ltr">{p.customerPhone}</span>
                  </div>
                  <div className="flex items-start gap-2 min-w-0 sm:col-span-2">
                    <Button size="sm" variant="ghost" className="h-7 px-2 shrink-0" onClick={() => copy(`${p.province} - ${p.customerAddress}`)}><Copy size={12} /></Button>
                    <MapPin size={12} className="mt-1 shrink-0" />
                    <span className="text-muted-foreground">{p.province} - {p.customerAddress}</span>
                  </div>
                </div>

                {p.notes && (
                  <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-lg mb-2">📝 {p.notes}</p>
                )}
                {p.adminNotes && (
                  <p className="text-xs text-primary bg-primary/10 p-2 rounded-lg mb-2">🛠 {p.adminNotes}</p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Select value={p.status} onValueChange={v => updateStatus(p.id, v as PreorderStatus)}>
                    <SelectTrigger className="w-48 h-9" style={{ borderRadius: 12 }}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[200]">
                      {STATUS_OPTIONS.map(s => (
                        <SelectItem key={s} value={s}>{PREORDER_STATUS_LABELS[s]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="sm" variant="outline" onClick={() => { setSelected(p); setAdminNotes(p.adminNotes || ''); }}>
                    تعديل الملاحظات
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="destructive" className="gap-1"><Trash2 size={14} /> حذف</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar">
                      <AlertDialogHeader>
                        <AlertDialogTitle>حذف الطلب المسبق</AlertDialogTitle>
                        <AlertDialogDescription>هل أنت متأكد من حذف الطلب #{p.orderNumber}؟ لا يمكن التراجع.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>إلغاء</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove(p.id)}>حذف</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Admin notes dialog */}
      <Dialog open={!!selected} onOpenChange={o => !o && setSelected(null)}>
        <DialogContent data-admin-dialog="" dir="rtl" lang="ar">
          <DialogHeader>
            <DialogTitle>ملاحظات الإدارة - #{selected?.orderNumber}</DialogTitle>
          </DialogHeader>
          <Textarea
            value={adminNotes}
            onChange={e => setAdminNotes(e.target.value)}
            rows={4}
            placeholder="ملاحظة داخلية للأدمن..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSelected(null)}>إلغاء</Button>
            <Button onClick={async () => {
              if (selected) {
                await updateStatus(selected.id, selected.status, adminNotes);
                setSelected(null);
                toast({ title: 'تم حفظ الملاحظات' });
              }
            }}>حفظ</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Preorders;
