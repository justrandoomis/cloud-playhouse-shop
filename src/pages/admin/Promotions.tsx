import { useState } from 'react';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { Promotion } from '@/hooks/usePromotions';
import { useProducts } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Trash2, Percent, Tag, Gift, Sparkles, Pencil, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const Promotions = () => {
  const { promotions, loading, addPromotion, updatePromotion, deletePromotion } = useSharedPromotions();
  const { products } = useProducts();
  const { categories } = useCategories();
  const { toast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [discountPercentage, setDiscountPercentage] = useState('10');
  const [scopeType, setScopeType] = useState<'all' | 'category' | 'product'>('all');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [ribbonText, setRibbonText] = useState('');
  const [ribbonColor, setRibbonColor] = useState('#ef4444');
  const [endsAt, setEndsAt] = useState('');

  const resetForm = () => {
    setName(''); setDiscountPercentage('10'); setScopeType('all');
    setSelectedCategories([]); setSelectedProducts([]);
    setRibbonText(''); setRibbonColor('#ef4444'); setEndsAt('');
    setEditingId(null);
  };

  const startEdit = (promo: Promotion) => {
    setEditingId(promo.id);
    setName(promo.name);
    setDiscountPercentage(String(promo.discountPercentage));
    setScopeType(promo.scopeType);
    setSelectedCategories(promo.scopeType === 'category' ? promo.scopeValues : []);
    setSelectedProducts(promo.scopeType === 'product' ? promo.scopeValues : []);
    setRibbonText(promo.ribbonText || '');
    setRibbonColor(promo.ribbonColor);
    setEndsAt(promo.endsAt ? new Date(promo.endsAt).toISOString().slice(0, 16) : '');
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!name || !discountPercentage) {
      toast({ title: 'خطأ', description: 'يرجى ملء الحقول المطلوبة', variant: 'destructive' });
      return;
    }
    const scopeValues = scopeType === 'category' ? selectedCategories : scopeType === 'product' ? selectedProducts : [];

    if (editingId) {
      const result = await updatePromotion(editingId, {
        name,
        discountPercentage: Number(discountPercentage),
        scopeType,
        scopeValues,
        ribbonText: ribbonText || `${name} ${discountPercentage}%`,
        ribbonColor,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      });
      if (result.success) {
        toast({ title: 'تم بنجاح', description: 'تم تحديث العرض الترويجي' });
        setShowForm(false);
        resetForm();
      }
    } else {
      const result = await addPromotion({
        name,
        discountPercentage: Number(discountPercentage),
        scopeType,
        scopeValues,
        ribbonText: ribbonText || `${name} ${discountPercentage}%`,
        ribbonColor,
        isActive: true,
        startsAt: new Date().toISOString(),
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      });
      if (result.success) {
        toast({ title: 'تم بنجاح', description: 'تمت إضافة العرض الترويجي' });
        setShowForm(false);
        resetForm();
      }
    }
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  const toggleProduct = (pid: string) => {
    setSelectedProducts(prev => prev.includes(pid) ? prev.filter(p => p !== pid) : [...prev, pid]);
  };

  const scopeLabel = (p: Promotion) => {
    if (p.scopeType === 'all') return 'جميع المنتجات';
    if (p.scopeType === 'category') return `أقسام: ${p.scopeValues.join('، ')}`;
    return `${p.scopeValues.length} منتج`;
  };

  return (
    <div className="space-y-4 sm:space-y-6" dir="rtl">
      <div className="admin-heading flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="text-primary shrink-0" size={24} />
          <h1 className="text-lg sm:text-2xl font-bold text-foreground">العروض الترويجية</h1>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(!showForm); }} className="gap-2 w-full sm:w-auto" style={{ borderRadius: '15px' }}>
          <Plus size={18} />
          إضافة عرض
        </Button>
      </div>

      {showForm && (
        <div className="bg-muted/50 border border-border rounded-2xl p-3 sm:p-6 space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            {editingId ? <Pencil size={20} className="text-primary" /> : <Gift size={20} className="text-primary" />}
            {editingId ? 'تعديل العرض الترويجي' : 'عرض ترويجي جديد'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>اسم العرض *</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="مثال: تخفيضات العيد" />
            </div>
            <div>
              <Label>نسبة الخصم % *</Label>
              <Input type="number" value={discountPercentage} onChange={e => setDiscountPercentage(e.target.value)} min="1" max="99" />
            </div>
          </div>

          <div>
            <Label>نطاق التطبيق</Label>
            <Select value={scopeType} onValueChange={v => {
              if (v === 'all' || v === 'category' || v === 'product') setScopeType(v);
            }}>
              <SelectTrigger style={{ borderRadius: '12px' }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع المنتجات</SelectItem>
                <SelectItem value="category">أقسام محددة</SelectItem>
                <SelectItem value="product">منتجات محددة</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {scopeType === 'category' && (
            <div className="space-y-2">
              <Label>اختر الأقسام</Label>
              <div className="flex flex-wrap gap-2">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => toggleCategory(cat.name)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-all ${
                      selectedCategories.includes(cat.name)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background border-border hover:border-primary'
                    }`}
                  >
                    {cat.icon && <span className="ml-1">{cat.icon}</span>}
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {scopeType === 'product' && (
            <div className="space-y-2">
              <Label>اختر المنتجات</Label>
              <div className="max-h-48 overflow-y-auto space-y-1 border border-border rounded-xl p-3">
                {products.map(p => (
                  <label key={p.id} className="flex items-center gap-2 py-1 cursor-pointer hover:bg-muted/50 px-2 rounded-lg">
                    <Checkbox
                      checked={selectedProducts.includes(p.id)}
                      onCheckedChange={() => toggleProduct(p.id)}
                    />
                    <span className="text-sm">{p.name}</span>
                    <span className="text-xs text-muted-foreground mr-auto">{p.price.toLocaleString()} د.ع</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <Label>نص الشريط</Label>
              <Input value={ribbonText} onChange={e => setRibbonText(e.target.value)} placeholder={`${name || 'عيد مبارك'} ${discountPercentage}%`} />
            </div>
            <div>
              <Label>لون الشريط</Label>
              <div className="flex gap-2 items-center">
                <input type="color" value={ribbonColor} onChange={e => setRibbonColor(e.target.value)} className="w-10 h-10 rounded-lg border-0 cursor-pointer" />
                <Input value={ribbonColor} onChange={e => setRibbonColor(e.target.value)} className="flex-1" />
              </div>
            </div>
            <div>
              <Label>تاريخ الانتهاء (اختياري)</Label>
              <Input type="datetime-local" value={endsAt} onChange={e => setEndsAt(e.target.value)} />
            </div>
          </div>

          {/* Preview */}
          <div className="bg-background rounded-xl p-4 border border-border">
            <Label className="text-xs text-muted-foreground mb-2 block">معاينة الشريط</Label>
            <div className="relative w-32 h-32 bg-muted rounded-xl overflow-hidden">
              <div className="absolute top-0 left-0 z-10" style={{ width: '100%', height: '100%' }}>
                <div
                  className="absolute text-white text-[9px] font-bold text-center leading-tight"
                  style={{
                    background: ribbonColor,
                    width: '120px',
                    padding: '4px 0',
                    top: '14px',
                    left: '-32px',
                    transform: 'rotate(-45deg)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  }}
                >
                  {ribbonText || `${name || 'عرض'} ${discountPercentage}%`}
                </div>
              </div>
              <div className="flex items-center justify-center h-full text-muted-foreground text-xs">منتج</div>
            </div>
          </div>

          <div className="flex gap-3 justify-end flex-col sm:flex-row">
            <Button variant="outline" onClick={() => { setShowForm(false); resetForm(); }} className="w-full sm:w-auto" style={{ borderRadius: '12px' }}>إلغاء</Button>
            <Button onClick={handleSubmit} className="gap-2 w-full sm:w-auto" style={{ borderRadius: '12px' }}>
              {editingId ? <Save size={16} /> : <Plus size={16} />}
              {editingId ? 'حفظ التعديلات' : 'إضافة العرض'}
            </Button>
          </div>
        </div>
      )}

      {/* Promotions List */}
      {loading ? (
        <div className="text-center py-8 text-muted-foreground">جاري التحميل...</div>
      ) : promotions.length === 0 ? (
        <div className="admin-empty text-center py-12 text-muted-foreground">
          <Sparkles size={48} className="mx-auto mb-3 opacity-40" />
          <p>لا توجد عروض ترويجية</p>
        </div>
      ) : (
        <div className="space-y-3">
          {promotions.map(promo => (
            <div key={promo.id} className="bg-background border border-border rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0" style={{ background: `${promo.ribbonColor}15` }}>
                  <div
                    className="absolute text-white text-[5px] sm:text-[6px] font-bold text-center leading-tight"
                    style={{
                      background: promo.ribbonColor,
                      width: '60px',
                      padding: '2px 0',
                      top: '8px',
                      left: '-16px',
                      transform: 'rotate(-45deg)',
                    }}
                  >
                    {promo.ribbonText}
                  </div>
                  <div className="flex items-center justify-center h-full">
                    <Percent size={14} className="text-muted-foreground" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-bold text-foreground text-sm sm:text-base truncate">{promo.name}</span>
                    <Badge variant={promo.isActive ? 'default' : 'secondary'} className="text-[10px]">
                      {promo.isActive ? 'فعال' : 'متوقف'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs text-muted-foreground flex-wrap">
                    <span className="flex items-center gap-1"><Percent size={11} /> {promo.discountPercentage}%</span>
                    <span className="flex items-center gap-1"><Tag size={11} /> {scopeLabel(promo)}</span>
                  </div>
                  {promo.endsAt && (
                    <p className="text-[10px] text-muted-foreground mt-1">
                      ينتهي: {new Date(promo.endsAt).toLocaleDateString('ar-IQ')}
                    </p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 justify-end shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => startEdit(promo)}
                  className="text-primary hover:text-primary"
                >
                  <Pencil size={16} />
                </Button>
                <Switch
                  checked={promo.isActive}
                  onCheckedChange={(v) => updatePromotion(promo.id, { isActive: v })}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deletePromotion(promo.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Promotions;
