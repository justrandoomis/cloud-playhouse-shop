import { useState, useMemo } from 'react';
import { Plus, Trash2, Search, ShoppingCart, Calendar, Package, ChevronDown, ChevronUp, Barcode, TrendingUp, AlertTriangle, Archive, MapPin, BarChart3, Filter, Pencil, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { usePurchases, Purchase, PurchaseItem } from '@/hooks/usePurchases';
import { useProducts } from '@/hooks/useProducts';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import ShelfView from '@/components/admin/ShelfView';
import { exportPurchasesToCSV, exportPurchasesToPrintablePDF } from '@/lib/purchaseExport';

const Purchases = () => {
  const { toast } = useToast();
  const { purchases, loading, addPurchase, updatePurchase, deletePurchase } = usePurchases();
  const { products, refetch: refetchProducts } = useProducts(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [expandedPurchase, setExpandedPurchase] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<'all' | 'week' | 'month' | 'year'>('all');

  const [formData, setFormData] = useState({ supplierName: '', purchaseDate: new Date().toISOString().split('T')[0], notes: '' });
  const [items, setItems] = useState<Omit<PurchaseItem, 'id'>[]>([]);
  const [newItem, setNewItem] = useState({ productId: '', productName: '', quantity: '1', unitCost: '' });
  const [barcodeSearch, setBarcodeSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');

  // Get unique shelf codes
  const existingShelves = useMemo(() => {
    const shelves = new Set<string>();
    products.forEach((p) => { if (p.shelfCode?.trim()) shelves.add(p.shelfCode.trim()); });
    return Array.from(shelves).sort();
  }, [products]);

  // Stats
  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = purchases.filter(p => { const d = new Date(p.purchaseDate); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
    return {
      totalThisMonth: thisMonth.reduce((s, p) => s + p.totalAmount, 0),
      totalAll: purchases.reduce((s, p) => s + p.totalAmount, 0),
      totalItems: purchases.reduce((s, p) => s + p.items.length, 0),
      suppliers: new Set(purchases.map(p => p.supplierName)).size,
      lowStockProducts: products.filter(p => (p.stock || 0) <= 3).length,
    };
  }, [purchases, products]);

  // Filtering
  const filteredPurchases = useMemo(() => {
    let result = purchases;
    if (searchQuery) result = result.filter(p => p.supplierName.includes(searchQuery) || p.items.some(i => i.productName.includes(searchQuery)));
    if (dateFilter !== 'all') {
      const now = new Date();
      result = result.filter(p => {
        const d = new Date(p.purchaseDate);
        if (dateFilter === 'week') return (now.getTime() - d.getTime()) < 7 * 86400000;
        if (dateFilter === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        if (dateFilter === 'year') return d.getFullYear() === now.getFullYear();
        return true;
      });
    }
    return result;
  }, [purchases, searchQuery, dateFilter]);

  const filteredProducts = products.filter(p => !productSearch || p.name.includes(productSearch) || p.barcode?.includes(productSearch));

  const resetForm = () => {
    setFormData({ supplierName: '', purchaseDate: new Date().toISOString().split('T')[0], notes: '' });
    setItems([]);
    setNewItem({ productId: '', productName: '', quantity: '1', unitCost: '' });
    setBarcodeSearch('');
    setProductSearch('');
    setEditingPurchase(null);
  };

  const openEditDialog = (purchase: Purchase) => {
    setEditingPurchase(purchase);
    setFormData({
      supplierName: purchase.supplierName,
      purchaseDate: purchase.purchaseDate.toISOString().split('T')[0],
      notes: purchase.notes || '',
    });
    setItems(purchase.items.map(i => ({
      productId: i.productId,
      productName: i.productName,
      quantity: i.quantity,
      unitCost: i.unitCost,
      totalCost: i.totalCost,
    })));
    setIsDialogOpen(true);
  };

  const handleBarcodeSearch = () => {
    if (!barcodeSearch) return;
    const product = products.find((p) => p.barcode === barcodeSearch);
    if (product) { handleProductSelect(product.id); setBarcodeSearch(''); }
    else toast({ title: 'لم يتم العثور على المنتج', description: `لا يوجد منتج بالباركود: ${barcodeSearch}`, variant: 'destructive' });
  };

  const handleProductSelect = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (product) setNewItem({ ...newItem, productId, productName: product.name, unitCost: product.cost.toString() });
  };

  const handleAddItem = () => {
    if (!newItem.productName || !newItem.unitCost || !newItem.quantity) {
      toast({ title: 'خطأ', description: 'يرجى إدخال بيانات المنتج', variant: 'destructive' });
      return;
    }
    const quantity = parseInt(newItem.quantity);
    const unitCost = parseFloat(newItem.unitCost);
    setItems(prev => [...prev, { productId: newItem.productId || undefined, productName: newItem.productName, quantity, unitCost, totalCost: quantity * unitCost }]);
    setNewItem({ productId: '', productName: '', quantity: '1', unitCost: '' });
  };

  const handleRemoveItem = (index: number) => setItems(prev => prev.filter((_, i) => i !== index));
  const totalAmount = items.reduce((sum, item) => sum + item.totalCost, 0);

  const handleSubmit = async () => {
    if (!formData.supplierName) { toast({ title: 'خطأ', description: 'يرجى إدخال اسم المورد', variant: 'destructive' }); return; }
    if (items.length === 0) { toast({ title: 'خطأ', description: 'يرجى إضافة منتج واحد على الأقل', variant: 'destructive' }); return; }

    const purchaseData = { supplierName: formData.supplierName, purchaseDate: new Date(formData.purchaseDate), totalAmount, notes: formData.notes || undefined };

    let result;
    if (editingPurchase) {
      result = await updatePurchase(editingPurchase.id, purchaseData, items);
      if (result.success) toast({ title: 'تم تحديث سجل الشراء بنجاح' });
    } else {
      result = await addPurchase(purchaseData, items);
      if (result.success) toast({ title: 'تم إضافة سجل الشراء بنجاح' });
    }
    if (result.success) { setIsDialogOpen(false); resetForm(); }
  };

  const handleDelete = async (id: string) => {
    const result = await deletePurchase(id);
    if (result.success) toast({ title: 'تم حذف سجل الشراء' });
  };

  if (loading && purchases.length === 0) {
    return (<div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>);
  }

  // Shared form for add/edit
  const PurchaseForm = () => (
    <div className="space-y-4 py-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="supplierName">اسم المورد *</Label>
          <Input id="supplierName" value={formData.supplierName} onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })} placeholder="اسم المورد" className="mt-1" style={{ borderRadius: '15px' }} />
        </div>
        <div>
          <Label htmlFor="purchaseDate">تاريخ الشراء</Label>
          <Input id="purchaseDate" type="date" value={formData.purchaseDate} onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })} className="mt-1" dir="ltr" style={{ borderRadius: '15px' }} />
        </div>
      </div>
      <div>
        <Label htmlFor="notes">ملاحظات</Label>
        <Textarea id="notes" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="ملاحظات إضافية" className="mt-1" style={{ borderRadius: '15px' }} />
      </div>

      <Card style={{ borderRadius: '20px' }}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2"><Package size={16} className="text-primary" />المنتجات المشتراة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.length > 0 && (
            <div className="space-y-2">
              {items.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-muted/50" style={{ borderRadius: '12px' }}>
                  <div>
                    <span className="font-medium">{item.productName}</span>
                    <span className="text-sm text-muted-foreground mr-2">{item.quantity} × {item.unitCost.toLocaleString()} د.ع</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{item.totalCost.toLocaleString()} د.ع</Badge>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveItem(index)}><Trash2 size={14} /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Barcode */}
          <div className="flex gap-2 items-end mb-2">
            <div className="flex-1">
              <Label className="text-xs flex items-center gap-1"><Barcode size={14} />البحث بالباركود</Label>
              <Input value={barcodeSearch} onChange={(e) => setBarcodeSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleBarcodeSearch()} placeholder="امسح الباركود" className="mt-1 h-9" dir="ltr" style={{ borderRadius: '10px' }} />
            </div>
            <Button onClick={handleBarcodeSearch} size="sm" variant="secondary" className="h-9" style={{ borderRadius: '10px' }}><Search size={16} /></Button>
          </div>

          {/* Product Search */}
          <div className="mb-2">
            <Label className="text-xs">البحث عن المنتج</Label>
            <Input value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="ابحث باسم المنتج..." className="mt-1 h-9" style={{ borderRadius: '10px' }} />
          </div>

          <div className="grid grid-cols-5 gap-2 items-end">
            <div className="col-span-2">
              <Label className="text-xs">المنتج</Label>
              <Select value={newItem.productId} onValueChange={handleProductSelect}>
                <SelectTrigger className="mt-1 h-9" style={{ borderRadius: '10px' }}><SelectValue placeholder="اختر منتج" /></SelectTrigger>
                <SelectContent style={{ borderRadius: '15px' }} className="max-h-60">
                  {filteredProducts.map((p) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">الكمية</Label>
              <Input type="number" value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })} className="mt-1 h-9" dir="ltr" style={{ borderRadius: '10px' }} />
            </div>
            <div>
              <Label className="text-xs">السعر</Label>
              <Input type="number" value={newItem.unitCost} onChange={(e) => setNewItem({ ...newItem, unitCost: e.target.value })} placeholder="0" className="mt-1 h-9" dir="ltr" style={{ borderRadius: '10px' }} />
            </div>
            <Button onClick={handleAddItem} size="sm" className="h-9" style={{ borderRadius: '10px' }}><Plus size={16} /></Button>
          </div>

          <div className="text-center text-xs text-muted-foreground">أو</div>
          <div className="grid grid-cols-5 gap-2 items-end">
            <div className="col-span-2">
              <Label className="text-xs">اسم المنتج (يدوي)</Label>
              <Input value={newItem.productName} onChange={(e) => setNewItem({ ...newItem, productId: '', productName: e.target.value })} placeholder="اسم المنتج" className="mt-1 h-9" style={{ borderRadius: '10px' }} />
            </div>
            <div>
              <Label className="text-xs">الكمية</Label>
              <Input type="number" value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })} className="mt-1 h-9" dir="ltr" style={{ borderRadius: '10px' }} />
            </div>
            <div>
              <Label className="text-xs">السعر</Label>
              <Input type="number" value={newItem.unitCost} onChange={(e) => setNewItem({ ...newItem, unitCost: e.target.value })} placeholder="0" className="mt-1 h-9" dir="ltr" style={{ borderRadius: '10px' }} />
            </div>
            <Button onClick={handleAddItem} size="sm" className="h-9" style={{ borderRadius: '10px' }}><Plus size={16} /></Button>
          </div>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <div className="bg-primary/10 p-4 text-center" style={{ borderRadius: '15px' }}>
          <span className="text-muted-foreground">الإجمالي: </span>
          <span className="text-xl font-bold text-primary">{totalAmount.toLocaleString()} د.ع</span>
        </div>
      )}

      <Button onClick={handleSubmit} className="w-full" style={{ borderRadius: '15px' }}>
        {editingPurchase ? 'تحديث سجل الشراء' : 'حفظ سجل الشراء'}
      </Button>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="admin-heading flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary/10" style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}>
            <Archive size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">مخزون المتجر</h1>
            <p className="text-sm text-muted-foreground">{purchases.length} عملية شراء · {products.length} منتج</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Export */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5" style={{ borderRadius: '15px' }}>
                <Download size={16} />
                تصدير
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent style={{ borderRadius: '15px' }}>
              <DropdownMenuItem onClick={() => exportPurchasesToCSV(filteredPurchases)} className="gap-2">
                <FileSpreadsheet size={14} />
                Excel (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportPurchasesToPrintablePDF(filteredPurchases)} className="gap-2">
                <FileText size={14} />
                PDF / طباعة
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Add */}
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="gap-2" style={{ borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%' }}>
                <Plus size={18} />
                إضافة مشتريات
              </Button>
            </DialogTrigger>
            <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-2xl max-h-[90vh] overflow-y-auto" style={{ borderRadius: '25px' }}>
              <DialogHeader>
                <DialogTitle>{editingPurchase ? 'تعديل سجل الشراء' : 'إضافة سجل شراء جديد'}</DialogTitle>
              </DialogHeader>
              <PurchaseForm />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <Card style={{ borderRadius: '16px' }} className="bg-primary/5 border-primary/20">
          <CardContent className="p-3 text-center">
            <TrendingUp size={18} className="mx-auto mb-1 text-primary" />
            <p className="text-lg font-bold text-primary">{stats.totalThisMonth.toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground">مشتريات الشهر (د.ع)</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '16px' }} className="bg-blue-500/5 border-blue-500/20">
          <CardContent className="p-3 text-center">
            <BarChart3 size={18} className="mx-auto mb-1 text-blue-500" />
            <p className="text-lg font-bold text-blue-500">{stats.totalAll.toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground">إجمالي المشتريات (د.ع)</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '16px' }} className="bg-green-500/5 border-green-500/20">
          <CardContent className="p-3 text-center">
            <Package size={18} className="mx-auto mb-1 text-green-600" />
            <p className="text-lg font-bold text-green-600">{stats.totalItems}</p>
            <p className="text-[10px] text-muted-foreground">إجمالي الأصناف</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '16px' }} className="bg-purple-500/5 border-purple-500/20">
          <CardContent className="p-3 text-center">
            <ShoppingCart size={18} className="mx-auto mb-1 text-purple-500" />
            <p className="text-lg font-bold text-purple-500">{stats.suppliers}</p>
            <p className="text-[10px] text-muted-foreground">موردين</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '16px' }} className={`${stats.lowStockProducts > 0 ? 'bg-destructive/5 border-destructive/20' : 'bg-muted/30'}`}>
          <CardContent className="p-3 text-center">
            <AlertTriangle size={18} className={`mx-auto mb-1 ${stats.lowStockProducts > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
            <p className={`text-lg font-bold ${stats.lowStockProducts > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>{stats.lowStockProducts}</p>
            <p className="text-[10px] text-muted-foreground">مخزون منخفض</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs dir="rtl" defaultValue="purchases" className="space-y-4">
        <TabsList className="w-full grid grid-cols-3" style={{ borderRadius: '15px' }}>
          <TabsTrigger value="purchases" className="gap-1" style={{ borderRadius: '12px' }}><ShoppingCart size={14} /> المشتريات</TabsTrigger>
          <TabsTrigger value="shelves" className="gap-1" style={{ borderRadius: '12px' }}><MapPin size={14} /> الأرفف</TabsTrigger>
          <TabsTrigger value="lowstock" className="gap-1" style={{ borderRadius: '12px' }}><AlertTriangle size={14} /> مخزون منخفض</TabsTrigger>
        </TabsList>

        {/* Purchases Tab */}
        <TabsContent value="purchases" className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} aria-label="بحث باسم المورد أو المنتج..." placeholder="بحث باسم المورد أو المنتج..." className="pr-10" style={{ borderRadius: '15px' }} />
            </div>
            <Select value={dateFilter} onValueChange={v => { if (v === 'all' || v === 'week' || v === 'month' || v === 'year') setDateFilter(v); }}>
              <SelectTrigger className="w-36" style={{ borderRadius: '15px' }}><Filter size={14} className="ml-1" /><SelectValue /></SelectTrigger>
              <SelectContent style={{ borderRadius: '15px' }}>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="week">هذا الأسبوع</SelectItem>
                <SelectItem value="month">هذا الشهر</SelectItem>
                <SelectItem value="year">هذا العام</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            {filteredPurchases.map((purchase) => (
              <Collapsible key={purchase.id} open={expandedPurchase === purchase.id} onOpenChange={(open) => setExpandedPurchase(open ? purchase.id : null)}>
                <Card style={{ borderRadius: '20px' }}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors py-3 px-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/10" style={{ borderRadius: '12px' }}><ShoppingCart size={18} className="text-primary" /></div>
                          <div>
                            <CardTitle className="text-base">{purchase.supplierName}</CardTitle>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                              <Calendar size={12} />
                              {format(purchase.purchaseDate, 'dd MMMM yyyy', { locale: ar })}
                              <span>·</span>
                              <span>{purchase.items.length} صنف</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-sm px-3 py-1 font-bold">{purchase.totalAmount.toLocaleString()} د.ع</Badge>
                          {expandedPurchase === purchase.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0 px-4 pb-4">
                      <div role="region" aria-label="تفاصيل المشتريات" tabIndex={0} className="purchase-items bg-muted/30 mb-3" style={{ borderRadius: '14px' }}>
                        <div className="grid grid-cols-12 gap-2 p-2 text-xs font-medium text-muted-foreground border-b border-border">
                          <div className="col-span-5">المنتج</div>
                          <div className="col-span-2 text-center">الكمية</div>
                          <div className="col-span-2 text-center">سعر الوحدة</div>
                          <div className="col-span-3 text-center">الإجمالي</div>
                        </div>
                        {purchase.items.map((item) => (
                          <div key={item.id} className="grid grid-cols-12 gap-2 p-2 text-sm items-center border-b border-border/50 last:border-0">
                            <div className="col-span-5 font-medium truncate">{item.productName}</div>
                            <div className="col-span-2 text-center"><Badge variant="secondary" className="text-xs">{item.quantity}</Badge></div>
                            <div className="col-span-2 text-center text-muted-foreground">{item.unitCost.toLocaleString()}</div>
                            <div className="col-span-3 text-center font-medium">{item.totalCost.toLocaleString()} د.ع</div>
                          </div>
                        ))}
                        <div className="grid grid-cols-12 gap-2 p-2 bg-primary/5 font-bold text-sm">
                          <div className="col-span-5">المجموع</div>
                          <div className="col-span-2 text-center">{purchase.items.reduce((s, i) => s + i.quantity, 0)}</div>
                          <div className="col-span-2"></div>
                          <div className="col-span-3 text-center text-primary">{purchase.totalAmount.toLocaleString()} د.ع</div>
                        </div>
                      </div>

                      {purchase.notes && (
                        <p className="text-sm text-muted-foreground bg-muted/30 p-2 mb-3" style={{ borderRadius: '10px' }}>📝 {purchase.notes}</p>
                      )}

                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" className="gap-1" style={{ borderRadius: '10px' }} onClick={() => openEditDialog(purchase)}>
                          <Pencil size={14} /> تعديل
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm" className="gap-1" style={{ borderRadius: '10px' }}><Trash2 size={14} /> حذف</Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '20px' }}>
                            <AlertDialogHeader>
                              <AlertDialogTitle>حذف سجل الشراء</AlertDialogTitle>
                              <AlertDialogDescription>هل أنت متأكد من حذف سجل الشراء هذا؟</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel style={{ borderRadius: '10px' }}>إلغاء</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(purchase.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" style={{ borderRadius: '10px' }}>حذف</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            ))}
          </div>

          {filteredPurchases.length === 0 && (
            <div className="admin-empty text-center py-12 text-muted-foreground">
              <ShoppingCart size={48} className="mx-auto mb-4 opacity-50" />
              <p>لا يوجد سجلات شراء</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="shelves">
          <ShelfView products={products} onProductsUpdated={() => refetchProducts()} />
        </TabsContent>

        <TabsContent value="lowstock" className="space-y-3">
          {products
            .filter(p => (p.stock || 0) <= 5)
            .sort((a, b) => (a.stock || 0) - (b.stock || 0))
            .map((product) => (
              <Card key={product.id} style={{ borderRadius: '16px' }} className={(product.stock || 0) === 0 ? 'border-destructive/50' : ''}>
                <CardContent className="flex items-center gap-3 p-3">
                  <img src={product.image || '/logo.png'} alt={product.name} className="w-12 h-12 object-cover rounded-lg shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{product.name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {product.shelfCode && (<Badge variant="outline" className="text-[10px] gap-0.5"><MapPin size={10} /> {product.shelfCode}</Badge>)}
                      <span>{product.price?.toLocaleString()} د.ع</span>
                    </div>
                  </div>
                  <div className="text-center shrink-0">
                    <Badge variant={(product.stock || 0) === 0 ? 'destructive' : 'secondary'} className="text-sm px-3">{product.stock || 0}</Badge>
                    <p className="text-[10px] text-muted-foreground mt-0.5">مخزون</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          {products.filter(p => (p.stock || 0) <= 5).length === 0 && (
            <div className="admin-empty text-center py-12 text-muted-foreground">
              <Package size={48} className="mx-auto mb-4 opacity-50" />
              <p>جميع المنتجات بمخزون كافٍ 🎉</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Purchases;
