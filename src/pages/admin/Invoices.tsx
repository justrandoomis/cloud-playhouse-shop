import { useState } from 'react';
import { Plus, Trash2, Search, FileText, Printer, User, Phone, MapPin } from 'lucide-react';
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
import { useManualInvoices, InvoiceItem } from '@/hooks/useManualInvoices';
import { useCustomers } from '@/hooks/useCustomers';
import { useProducts } from '@/hooks/useProducts';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const Invoices = () => {
  const { toast } = useToast();
  const { invoices, loading, addInvoice, deleteInvoice } = useManualInvoices();
  const { customers } = useCustomers();
  const { products } = useProducts(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<typeof invoices[0] | null>(null);

  const [formData, setFormData] = useState({
    customerId: '',
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    discount: '0',
    notes: '',
  });

  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [newItem, setNewItem] = useState({
    productId: '',
    productName: '',
    quantity: '1',
    price: '',
  });

  const filteredInvoices = invoices.filter(
    (inv) =>
      inv.invoiceNumber.includes(searchQuery) ||
      inv.customerName.includes(searchQuery)
  );

  const resetForm = () => {
    setFormData({
      customerId: '',
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      discount: '0',
      notes: '',
    });
    setItems([]);
    setNewItem({ productId: '', productName: '', quantity: '1', price: '' });
  };

  const handleCustomerSelect = (customerId: string) => {
    const customer = customers.find((c) => c.id === customerId);
    if (customer) {
      setFormData({
        ...formData,
        customerId,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerAddress: customer.address || '',
      });
    }
  };

  const handleProductSelect = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (product) {
      setNewItem({
        ...newItem,
        productId,
        productName: product.name,
        price: product.price.toString(),
      });
    }
  };

  const handleAddItem = () => {
    if (!newItem.productName || !newItem.price || !newItem.quantity) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال بيانات المنتج',
        variant: 'destructive',
      });
      return;
    }

    const quantity = parseInt(newItem.quantity);
    const price = parseFloat(newItem.price);

    setItems((prev) => [
      ...prev,
      {
        productId: newItem.productId || undefined,
        productName: newItem.productName,
        quantity,
        price,
        total: quantity * price,
      },
    ]);

    setNewItem({ productId: '', productName: '', quantity: '1', price: '' });
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const discount = parseFloat(formData.discount) || 0;
  const total = subtotal - discount;

  const handleSubmit = async () => {
    if (!formData.customerName) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال اسم الزبون',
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

    const result = await addInvoice({
      customerId: formData.customerId || undefined,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone || undefined,
      customerAddress: formData.customerAddress || undefined,
      items,
      subtotal,
      discount,
      total,
      notes: formData.notes || undefined,
    });

    if (result.success) {
      toast({ title: `تم إنشاء الفاتورة ${result.invoiceNumber}` });
      setIsDialogOpen(false);
      resetForm();
    }
  };

  const handleDelete = async (id: string) => {
    const result = await deleteInvoice(id);
    if (result.success) {
      toast({ title: 'تم حذف الفاتورة' });
    }
  };

  if (loading && invoices.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="admin-heading flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="flex items-center gap-3">
          <div
            className="p-3 bg-primary/10"
            style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
          >
            <FileText size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">الفواتير</h1>
            <p className="text-sm text-muted-foreground">{invoices.length} فاتورة</p>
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
              إنشاء فاتورة
            </Button>
          </DialogTrigger>
          <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-2xl max-h-[90vh] overflow-y-auto" style={{ borderRadius: '25px' }}>
            <DialogHeader>
              <DialogTitle>إنشاء فاتورة جديدة</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Customer Selection */}
              <div>
                <Label>اختيار زبون موجود</Label>
                <Select value={formData.customerId} onValueChange={handleCustomerSelect}>
                  <SelectTrigger className="mt-1" style={{ borderRadius: '15px' }}>
                    <SelectValue placeholder="اختر من الزبائن" />
                  </SelectTrigger>
                  <SelectContent style={{ borderRadius: '15px' }}>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} - {c.phone}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="text-center text-xs text-muted-foreground">أو أدخل يدوياً</div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="customerName">اسم الزبون *</Label>
                  <Input
                    id="customerName"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    placeholder="اسم الزبون"
                    className="mt-1"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
                <div>
                  <Label htmlFor="customerPhone">رقم الهاتف</Label>
                  <Input
                    id="customerPhone"
                    value={formData.customerPhone}
                    onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                    placeholder="07xxxxxxxxx"
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="customerAddress">العنوان</Label>
                <Input
                  id="customerAddress"
                  value={formData.customerAddress}
                  onChange={(e) => setFormData({ ...formData, customerAddress: e.target.value })}
                  placeholder="العنوان"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              {/* Items Section */}
              <Card style={{ borderRadius: '20px' }}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">المنتجات</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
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
                              {item.quantity} × {item.price.toLocaleString()} د.ع
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{item.total.toLocaleString()} د.ع</Badge>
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

                  {/* Add Product */}
                  <div className="grid grid-cols-5 gap-2 items-end">
                    <div className="col-span-2">
                      <Label className="text-xs">المنتج</Label>
                      <Select value={newItem.productId} onValueChange={handleProductSelect}>
                        <SelectTrigger className="mt-1 h-9" style={{ borderRadius: '10px' }}>
                          <SelectValue placeholder="اختر منتج" />
                        </SelectTrigger>
                        <SelectContent style={{ borderRadius: '15px' }}>
                          {products.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name} - {p.price.toLocaleString()} د.ع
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
                        onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">السعر</Label>
                      <Input
                        type="number"
                        value={newItem.price}
                        onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <Button onClick={handleAddItem} size="sm" className="h-9" style={{ borderRadius: '10px' }}>
                      <Plus size={16} />
                    </Button>
                  </div>

                  {/* Manual entry */}
                  <div className="text-center text-xs text-muted-foreground">أو</div>
                  <div className="grid grid-cols-5 gap-2 items-end">
                    <div className="col-span-2">
                      <Label className="text-xs">اسم المنتج (يدوي)</Label>
                      <Input
                        value={newItem.productName}
                        onChange={(e) => setNewItem({ ...newItem, productId: '', productName: e.target.value })}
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
                        onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">السعر</Label>
                      <Input
                        type="number"
                        value={newItem.price}
                        onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <Button onClick={handleAddItem} size="sm" className="h-9" style={{ borderRadius: '10px' }}>
                      <Plus size={16} />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Totals */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>المجموع الفرعي:</span>
                  <span>{subtotal.toLocaleString()} د.ع</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="discount">الخصم (د.ع):</Label>
                  <Input
                    id="discount"
                    type="number"
                    value={formData.discount}
                    onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                    className="w-32 h-8"
                    dir="ltr"
                    style={{ borderRadius: '10px' }}
                  />
                </div>
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>الإجمالي:</span>
                  <span className="text-primary">{total.toLocaleString()} د.ع</span>
                </div>
              </div>

              <div>
                <Label htmlFor="notes">ملاحظات</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="ملاحظات"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              <Button onClick={handleSubmit} className="w-full" style={{ borderRadius: '15px' }}>
                إنشاء الفاتورة
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="بحث برقم الفاتورة أو اسم الزبون..." placeholder="بحث برقم الفاتورة أو اسم الزبون..."
          className="pr-10"
          style={{ borderRadius: '15px' }}
        />
      </div>

      {/* Invoices List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredInvoices.map((invoice) => (
          <Card key={invoice.id} style={{ borderRadius: '20px' }}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-lg">{invoice.invoiceNumber}</h3>
                  <p className="text-sm text-muted-foreground">
                    {format(invoice.createdAt, 'dd MMMM yyyy', { locale: ar })}
                  </p>
                </div>
                <Badge variant="outline" className="text-base px-3">
                  {invoice.total.toLocaleString()} د.ع
                </Badge>
              </div>

              <div className="space-y-1 text-sm">
                <div className="flex items-center gap-1">
                  <User size={14} className="text-muted-foreground" />
                  {invoice.customerName}
                </div>
                {invoice.customerPhone && (
                  <div className="flex items-center gap-1">
                    <Phone size={14} className="text-muted-foreground" />
                    <span dir="ltr">{invoice.customerPhone}</span>
                  </div>
                )}
              </div>

              <div className="text-xs text-muted-foreground mt-2">
                {invoice.items.length} منتج
              </div>

              <div className="flex justify-end gap-2 mt-3 pt-3 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1"
                  onClick={() => setSelectedInvoice(invoice)}
                >
                  <Printer size={14} />
                  عرض
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm" className="gap-1">
                      <Trash2 size={14} />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '20px' }}>
                    <AlertDialogHeader>
                      <AlertDialogTitle>حذف الفاتورة</AlertDialogTitle>
                      <AlertDialogDescription>
                        هل أنت متأكد من حذف الفاتورة {invoice.invoiceNumber}؟
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel style={{ borderRadius: '10px' }}>إلغاء</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(invoice.id)}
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
          </Card>
        ))}
      </div>

      {filteredInvoices.length === 0 && (
        <div className="admin-empty text-center py-12 text-muted-foreground">
          <FileText size={48} className="mx-auto mb-4 opacity-50" />
          <p>لا يوجد فواتير</p>
        </div>
      )}

      {/* Invoice Detail Dialog */}
      <Dialog open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
        <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-lg" style={{ borderRadius: '25px' }}>
          <DialogHeader>
            <DialogTitle>فاتورة {selectedInvoice?.invoiceNumber}</DialogTitle>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4">
              <div className="text-sm space-y-1">
                <p><strong>الزبون:</strong> {selectedInvoice.customerName}</p>
                {selectedInvoice.customerPhone && <p><strong>الهاتف:</strong> {selectedInvoice.customerPhone}</p>}
                {selectedInvoice.customerAddress && <p><strong>العنوان:</strong> {selectedInvoice.customerAddress}</p>}
                <p><strong>التاريخ:</strong> {format(selectedInvoice.createdAt, 'dd MMMM yyyy HH:mm', { locale: ar })}</p>
              </div>

              <div role="region" aria-label="بنود الفاتورة" tabIndex={0} className="border rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="p-2 text-right">المنتج</th>
                      <th className="p-2 text-center">الكمية</th>
                      <th className="p-2 text-left">السعر</th>
                      <th className="p-2 text-left">المجموع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoice.items.map((item, i) => (
                      <tr key={i} className="border-t">
                        <td className="p-2">{item.productName}</td>
                        <td className="p-2 text-center">{item.quantity}</td>
                        <td className="p-2 text-left">{item.price.toLocaleString()}</td>
                        <td className="p-2 text-left">{item.total.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>المجموع الفرعي:</span>
                  <span>{selectedInvoice.subtotal.toLocaleString()} د.ع</span>
                </div>
                {selectedInvoice.discount > 0 && (
                  <div className="flex justify-between text-red-500">
                    <span>الخصم:</span>
                    <span>-{selectedInvoice.discount.toLocaleString()} د.ع</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>الإجمالي:</span>
                  <span>{selectedInvoice.total.toLocaleString()} د.ع</span>
                </div>
              </div>

              {selectedInvoice.notes && (
                <p className="text-sm text-muted-foreground">ملاحظات: {selectedInvoice.notes}</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Invoices;
