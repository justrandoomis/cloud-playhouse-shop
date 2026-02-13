import { useState } from 'react';
import { Plus, Trash2, Search, ShoppingCart, Calendar, Package, ChevronDown, ChevronUp, Barcode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { usePurchases, PurchaseItem } from '@/hooks/usePurchases';
import { useProducts } from '@/hooks/useProducts';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const Purchases = () => {
  const { toast } = useToast();
  const { purchases, loading, addPurchase, deletePurchase } = usePurchases();
  const { products } = useProducts(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [expandedPurchase, setExpandedPurchase] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    supplierName: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const [items, setItems] = useState<Omit<PurchaseItem, 'id'>[]>([]);
  const [newItem, setNewItem] = useState({
    productId: '',
    productName: '',
    quantity: '1',
    unitCost: '',
  });
  const [barcodeSearch, setBarcodeSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const filteredPurchases = purchases.filter((p) =>
    p.supplierName.includes(searchQuery)
  );

  // Filter products for search
  const filteredProducts = products.filter((p) =>
    productSearch === '' || 
    p.name.includes(productSearch) ||
    (p as any).barcode?.includes(productSearch)
  );

  const resetForm = () => {
    setFormData({
      supplierName: '',
      purchaseDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setItems([]);
    setNewItem({ productId: '', productName: '', quantity: '1', unitCost: '' });
    setBarcodeSearch('');
    setProductSearch('');
  };

  const handleBarcodeSearch = () => {
    if (!barcodeSearch) return;
    const product = products.find((p: any) => p.barcode === barcodeSearch);
    if (product) {
      handleProductSelect(product.id);
      setBarcodeSearch('');
    } else {
      toast({
        title: 'لم يتم العثور على المنتج',
        description: `لا يوجد منتج بالباركود: ${barcodeSearch}`,
        variant: 'destructive',
      });
    }
  };

  const handleAddItem = () => {
    if (!newItem.productName || !newItem.unitCost || !newItem.quantity) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال بيانات المنتج',
        variant: 'destructive',
      });
      return;
    }

    const quantity = parseInt(newItem.quantity);
    const unitCost = parseFloat(newItem.unitCost);

    setItems((prev) => [
      ...prev,
      {
        productId: newItem.productId || undefined,
        productName: newItem.productName,
        quantity,
        unitCost,
        totalCost: quantity * unitCost,
      },
    ]);

    setNewItem({ productId: '', productName: '', quantity: '1', unitCost: '' });
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const totalAmount = items.reduce((sum, item) => sum + item.totalCost, 0);

  const handleSubmit = async () => {
    if (!formData.supplierName) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال اسم المورد',
        variant: 'destructive',
      });
      return;
    }

    if (items.length === 0) {
      toast({
        title: 'خطأ',
        description: 'يرجى إضافة منتج واحد على الأقل',
        variant: 'destructive',
      });
      return;
    }

    const result = await addPurchase(
      {
        supplierName: formData.supplierName,
        purchaseDate: new Date(formData.purchaseDate),
        totalAmount,
        notes: formData.notes || undefined,
      },
      items
    );

    if (result.success) {
      toast({ title: 'تم إضافة سجل الشراء بنجاح' });
      setIsDialogOpen(false);
      resetForm();
    }
  };

  const handleDelete = async (id: string) => {
    const result = await deletePurchase(id);
    if (result.success) {
      toast({ title: 'تم حذف سجل الشراء' });
    }
  };

  const handleProductSelect = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (product) {
      setNewItem({
        ...newItem,
        productId,
        productName: product.name,
        unitCost: product.cost.toString(),
      });
    }
  };

  if (loading && purchases.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="flex items-center gap-3">
          <div
            className="p-3 bg-primary/10"
            style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
          >
            <ShoppingCart size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">المشتريات</h1>
            <p className="text-sm text-muted-foreground">{purchases.length} سجل شراء</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                resetForm();
                setIsDialogOpen(true);
              }}
              className="gap-2"
              style={{ borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%' }}
            >
              <Plus size={18} />
              إضافة مشتريات
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" style={{ borderRadius: '25px' }}>
            <DialogHeader>
              <DialogTitle>إضافة سجل شراء جديد</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="supplierName">اسم المورد *</Label>
                  <Input
                    id="supplierName"
                    value={formData.supplierName}
                    onChange={(e) =>
                      setFormData({ ...formData, supplierName: e.target.value })
                    }
                    placeholder="اسم المورد"
                    className="mt-1"
                    style={{ borderRadius: '15px' }}
                  />
                </div>

                <div>
                  <Label htmlFor="purchaseDate">تاريخ الشراء</Label>
                  <Input
                    id="purchaseDate"
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) =>
                      setFormData({ ...formData, purchaseDate: e.target.value })
                    }
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="notes">ملاحظات</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="ملاحظات إضافية"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              {/* Items Section */}
              <Card style={{ borderRadius: '20px' }}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Package size={16} className="text-primary" />
                    المنتجات المشتراة
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Added Items */}
                  {items.length > 0 && (
                    <div className="space-y-2">
                      {items.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-muted/50"
                          style={{ borderRadius: '12px' }}
                        >
                          <div>
                            <span className="font-medium">{item.productName}</span>
                            <span className="text-sm text-muted-foreground mr-2">
                              {item.quantity} × {item.unitCost.toLocaleString()} د.ع
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">
                              {item.totalCost.toLocaleString()} د.ع
                            </Badge>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive"
                              onClick={() => handleRemoveItem(index)}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add New Item */}
                  {/* Barcode Search */}
                  <div className="flex gap-2 items-end mb-2">
                    <div className="flex-1">
                      <Label className="text-xs flex items-center gap-1">
                        <Barcode size={14} />
                        البحث بالباركود
                      </Label>
                      <Input
                        value={barcodeSearch}
                        onChange={(e) => setBarcodeSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleBarcodeSearch()}
                        placeholder="امسح الباركود أو أدخله"
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <Button
                      onClick={handleBarcodeSearch}
                      size="sm"
                      variant="secondary"
                      className="h-9"
                      style={{ borderRadius: '10px' }}
                    >
                      <Search size={16} />
                    </Button>
                  </div>

                  {/* Product Search */}
                  <div className="mb-2">
                    <Label className="text-xs">البحث عن المنتج</Label>
                    <Input
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="ابحث باسم المنتج..."
                      className="mt-1 h-9"
                      style={{ borderRadius: '10px' }}
                    />
                  </div>

                  <div className="grid grid-cols-5 gap-2 items-end">
                    <div className="col-span-2">
                      <Label className="text-xs">المنتج</Label>
                      <Select
                        value={newItem.productId}
                        onValueChange={handleProductSelect}
                      >
                        <SelectTrigger className="mt-1 h-9" style={{ borderRadius: '10px' }}>
                          <SelectValue placeholder="اختر منتج" />
                        </SelectTrigger>
                        <SelectContent style={{ borderRadius: '15px' }} className="max-h-60">
                          {filteredProducts.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">الكمية</Label>
                      <Input
                        type="number"
                        value={newItem.quantity}
                        onChange={(e) =>
                          setNewItem({ ...newItem, quantity: e.target.value })
                        }
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">السعر</Label>
                      <Input
                        type="number"
                        value={newItem.unitCost}
                        onChange={(e) =>
                          setNewItem({ ...newItem, unitCost: e.target.value })
                        }
                        placeholder="0"
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <Button
                      onClick={handleAddItem}
                      size="sm"
                      className="h-9"
                      style={{ borderRadius: '10px' }}
                    >
                      <Plus size={16} />
                    </Button>
                  </div>

                  {/* Or enter manually */}
                  <div className="text-center text-xs text-muted-foreground">أو</div>
                  <div className="grid grid-cols-5 gap-2 items-end">
                    <div className="col-span-2">
                      <Label className="text-xs">اسم المنتج (يدوي)</Label>
                      <Input
                        value={newItem.productName}
                        onChange={(e) =>
                          setNewItem({ ...newItem, productId: '', productName: e.target.value })
                        }
                        placeholder="اسم المنتج"
                        className="mt-1 h-9"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">الكمية</Label>
                      <Input
                        type="number"
                        value={newItem.quantity}
                        onChange={(e) =>
                          setNewItem({ ...newItem, quantity: e.target.value })
                        }
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">السعر</Label>
                      <Input
                        type="number"
                        value={newItem.unitCost}
                        onChange={(e) =>
                          setNewItem({ ...newItem, unitCost: e.target.value })
                        }
                        placeholder="0"
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <Button
                      onClick={handleAddItem}
                      size="sm"
                      className="h-9"
                      style={{ borderRadius: '10px' }}
                    >
                      <Plus size={16} />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Total */}
              {items.length > 0 && (
                <div
                  className="bg-primary/10 p-4 text-center"
                  style={{ borderRadius: '15px' }}
                >
                  <span className="text-muted-foreground">الإجمالي: </span>
                  <span className="text-xl font-bold text-primary">
                    {totalAmount.toLocaleString()} د.ع
                  </span>
                </div>
              )}

              <Button
                onClick={handleSubmit}
                className="w-full"
                style={{ borderRadius: '15px' }}
              >
                حفظ سجل الشراء
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          size={18}
        />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="بحث باسم المورد..."
          className="pr-10"
          style={{ borderRadius: '15px' }}
        />
      </div>

      {/* Purchases List */}
      <div className="space-y-4">
        {filteredPurchases.map((purchase) => (
          <Collapsible
            key={purchase.id}
            open={expandedPurchase === purchase.id}
            onOpenChange={(open) =>
              setExpandedPurchase(open ? purchase.id : null)
            }
          >
            <Card style={{ borderRadius: '20px' }}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div>
                        <CardTitle className="text-lg">{purchase.supplierName}</CardTitle>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <Calendar size={14} />
                          {format(purchase.purchaseDate, 'dd MMMM yyyy', { locale: ar })}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-base px-3 py-1">
                        {purchase.totalAmount.toLocaleString()} د.ع
                      </Badge>
                      <Badge variant="secondary">
                        {purchase.items.length} منتج
                      </Badge>
                      {expandedPurchase === purchase.id ? (
                        <ChevronUp size={18} />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </div>
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0">
                  {/* Items horizontal scroll */}
                  <ScrollArea className="w-full">
                    <div className="flex gap-3 pb-4">
                      {purchase.items.map((item) => (
                        <div
                          key={item.id}
                          className="shrink-0 p-3 bg-muted/50 min-w-[180px]"
                          style={{ borderRadius: '15px' }}
                        >
                          <p className="font-medium mb-1">{item.productName}</p>
                          <p className="text-sm text-muted-foreground">
                            {item.quantity} × {item.unitCost.toLocaleString()} د.ع
                          </p>
                          <p className="text-sm font-medium mt-1">
                            {item.totalCost.toLocaleString()} د.ع
                          </p>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>

                  {purchase.notes && (
                    <p className="text-sm text-muted-foreground mt-2">
                      ملاحظات: {purchase.notes}
                    </p>
                  )}

                  <div className="flex justify-end mt-4">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="gap-1">
                          <Trash2 size={14} />
                          حذف
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent style={{ borderRadius: '20px' }}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>حذف سجل الشراء</AlertDialogTitle>
                          <AlertDialogDescription>
                            هل أنت متأكد من حذف سجل الشراء هذا؟
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel style={{ borderRadius: '10px' }}>
                            إلغاء
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(purchase.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            style={{ borderRadius: '10px' }}
                          >
                            حذف
                          </AlertDialogAction>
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
        <div className="text-center py-12 text-muted-foreground">
          <ShoppingCart size={48} className="mx-auto mb-4 opacity-50" />
          <p>لا يوجد سجلات شراء</p>
        </div>
      )}
    </div>
  );
};

export default Purchases;
