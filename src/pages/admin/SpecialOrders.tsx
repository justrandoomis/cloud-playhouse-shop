import { useState } from 'react';
import { Plus, Trash2, Search, ClipboardList, Calendar, Phone, User, Link as LinkIcon, DollarSign, ChevronDown, ChevronUp } from 'lucide-react';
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
import { useSpecialOrders, SpecialOrder, SPECIAL_ORDER_STATUS_LABELS, SPECIAL_ORDER_STATUS_COLORS, SpecialOrderStatus } from '@/hooks/useSpecialOrders';
import { useCustomers } from '@/hooks/useCustomers';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const SpecialOrders = () => {
  const { toast } = useToast();
  const { orders, loading, addOrder, updateOrder, deleteOrder } = useSpecialOrders();
  const { customers } = useCustomers();
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<SpecialOrder | null>(null);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    customerId: '',
    customerName: '',
    customerPhone: '',
    orderDate: new Date().toISOString().split('T')[0],
    expectedDeliveryDate: '',
    status: 'new' as SpecialOrderStatus,
    estimatedValue: '',
    advancePayment: '',
    referenceLink: '',
    description: '',
    notes: '',
  });

  const filteredOrders = orders.filter(
    (o) =>
      o.orderNumber.includes(searchQuery) ||
      o.customerName.includes(searchQuery) ||
      o.customerPhone.includes(searchQuery)
  );

  const resetForm = () => {
    setFormData({
      customerId: '',
      customerName: '',
      customerPhone: '',
      orderDate: new Date().toISOString().split('T')[0],
      expectedDeliveryDate: '',
      status: 'new',
      estimatedValue: '',
      advancePayment: '',
      referenceLink: '',
      description: '',
      notes: '',
    });
    setEditingOrder(null);
  };

  const openEditDialog = (order: SpecialOrder) => {
    setEditingOrder(order);
    setFormData({
      customerId: order.customerId || '',
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      orderDate: order.orderDate.toISOString().split('T')[0],
      expectedDeliveryDate: order.expectedDeliveryDate
        ? order.expectedDeliveryDate.toISOString().split('T')[0]
        : '',
      status: order.status,
      estimatedValue: order.estimatedValue.toString(),
      advancePayment: order.advancePayment.toString(),
      referenceLink: order.referenceLink || '',
      description: order.description || '',
      notes: order.notes || '',
    });
    setIsDialogOpen(true);
  };

  const handleCustomerSelect = (customerId: string) => {
    const customer = customers.find((c) => c.id === customerId);
    if (customer) {
      setFormData({
        ...formData,
        customerId,
        customerName: customer.name,
        customerPhone: customer.phone,
      });
    }
  };

  const handleSubmit = async () => {
    if (!formData.customerName || !formData.customerPhone) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال بيانات الزبون',
        variant: 'destructive',
      });
      return;
    }

    const orderData = {
      customerId: formData.customerId || undefined,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone,
      orderDate: new Date(formData.orderDate),
      expectedDeliveryDate: formData.expectedDeliveryDate
        ? new Date(formData.expectedDeliveryDate)
        : undefined,
      status: formData.status,
      estimatedValue: parseFloat(formData.estimatedValue) || 0,
      advancePayment: parseFloat(formData.advancePayment) || 0,
      referenceLink: formData.referenceLink || undefined,
      description: formData.description || undefined,
      notes: formData.notes || undefined,
    };

    if (editingOrder) {
      const result = await updateOrder(editingOrder.id, orderData);
      if (result.success) {
        toast({ title: 'تم تحديث الطلب الخاص' });
        setIsDialogOpen(false);
        resetForm();
      }
    } else {
      const result = await addOrder(orderData);
      if (result.success) {
        toast({ title: `تم إنشاء الطلب الخاص ${result.orderNumber}` });
        setIsDialogOpen(false);
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    const result = await deleteOrder(id);
    if (result.success) {
      toast({ title: 'تم حذف الطلب الخاص' });
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: SpecialOrderStatus) => {
    const result = await updateOrder(orderId, { status: newStatus });
    if (result.success) {
      toast({ title: 'تم تحديث حالة الطلب' });
    }
  };

  if (loading && orders.length === 0) {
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
            <ClipboardList size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">الطلبات الخاصة</h1>
            <p className="text-sm text-muted-foreground">{orders.length} طلب</p>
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
              طلب خاص جديد
            </Button>
          </DialogTrigger>
          <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-lg max-h-[90vh] overflow-y-auto" style={{ borderRadius: '25px' }}>
            <DialogHeader>
              <DialogTitle>
                {editingOrder ? `تعديل ${editingOrder.orderNumber}` : 'إنشاء طلب خاص جديد'}
              </DialogTitle>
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
                  <Label htmlFor="customerPhone">رقم الهاتف *</Label>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="orderDate">تاريخ الطلب</Label>
                  <Input
                    id="orderDate"
                    type="date"
                    value={formData.orderDate}
                    onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })}
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
                <div>
                  <Label htmlFor="expectedDeliveryDate">تاريخ التسليم المتوقع</Label>
                  <Input
                    id="expectedDeliveryDate"
                    type="date"
                    value={formData.expectedDeliveryDate}
                    onChange={(e) => setFormData({ ...formData, expectedDeliveryDate: e.target.value })}
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="status">حالة الطلب</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value as SpecialOrderStatus })}
                >
                  <SelectTrigger className="mt-1" style={{ borderRadius: '15px' }}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent style={{ borderRadius: '15px' }}>
                    {Object.entries(SPECIAL_ORDER_STATUS_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="estimatedValue">القيمة التقديرية (د.ع)</Label>
                  <Input
                    id="estimatedValue"
                    type="number"
                    value={formData.estimatedValue}
                    onChange={(e) => setFormData({ ...formData, estimatedValue: e.target.value })}
                    placeholder="0"
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
                <div>
                  <Label htmlFor="advancePayment">الدفعة المقدمة (د.ع)</Label>
                  <Input
                    id="advancePayment"
                    type="number"
                    value={formData.advancePayment}
                    onChange={(e) => setFormData({ ...formData, advancePayment: e.target.value })}
                    placeholder="0"
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="referenceLink">رابط المنتج المرجعي</Label>
                <Input
                  id="referenceLink"
                  value={formData.referenceLink}
                  onChange={(e) => setFormData({ ...formData, referenceLink: e.target.value })}
                  placeholder="https://..."
                  className="mt-1"
                  dir="ltr"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              <div>
                <Label htmlFor="description">وصف الطلب</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="تفاصيل المنتج المطلوب"
                  className="mt-1"
                  rows={3}
                  style={{ borderRadius: '15px' }}
                />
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

              <Button onClick={handleSubmit} className="w-full" style={{ borderRadius: '15px' }}>
                {editingOrder ? 'تحديث' : 'إنشاء الطلب'}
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
          aria-label="بحث برقم الطلب أو اسم الزبون..." placeholder="بحث برقم الطلب أو اسم الزبون..."
          className="pr-10"
          style={{ borderRadius: '15px' }}
        />
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.map((order) => (
          <Collapsible
            key={order.id}
            open={expandedOrder === order.id}
            onOpenChange={(open) => setExpandedOrder(open ? order.id : null)}
          >
            <Card style={{ borderRadius: '20px' }}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          {order.orderNumber}
                          <Badge className={SPECIAL_ORDER_STATUS_COLORS[order.status]} style={{ borderRadius: '10px' }}>
                            {SPECIAL_ORDER_STATUS_LABELS[order.status]}
                          </Badge>
                        </CardTitle>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <User size={14} />
                            {order.customerName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Phone size={14} />
                            <span dir="ltr">{order.customerPhone}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-left">
                        <div className="font-bold">{order.estimatedValue.toLocaleString()} د.ع</div>
                        {order.advancePayment > 0 && (
                          <div className="text-xs text-green-600">
                            مدفوع: {order.advancePayment.toLocaleString()} د.ع
                          </div>
                        )}
                      </div>
                      {expandedOrder === order.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0 space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">تاريخ الطلب:</span>
                      <p className="font-medium">{format(order.orderDate, 'dd MMMM yyyy', { locale: ar })}</p>
                    </div>
                    {order.expectedDeliveryDate && (
                      <div>
                        <span className="text-muted-foreground">التسليم المتوقع:</span>
                        <p className="font-medium">{format(order.expectedDeliveryDate, 'dd MMMM yyyy', { locale: ar })}</p>
                      </div>
                    )}
                    {order.referenceLink && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">رابط مرجعي:</span>
                        <a
                          href={order.referenceLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-primary hover:underline"
                        >
                          <LinkIcon size={14} />
                          عرض الرابط
                        </a>
                      </div>
                    )}
                  </div>

                  {order.description && (
                    <div>
                      <span className="text-sm text-muted-foreground">الوصف:</span>
                      <p className="text-sm">{order.description}</p>
                    </div>
                  )}

                  {order.notes && (
                    <div>
                      <span className="text-sm text-muted-foreground">ملاحظات:</span>
                      <p className="text-sm">{order.notes}</p>
                    </div>
                  )}

                  {/* Status Change */}
                  <div className="flex items-center gap-2">
                    <Label className="text-sm">تغيير الحالة:</Label>
                    <Select
                      value={order.status}
                      onValueChange={(value) => handleStatusChange(order.id, value as SpecialOrderStatus)}
                    >
                      <SelectTrigger className="w-48" style={{ borderRadius: '10px' }}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent style={{ borderRadius: '15px' }}>
                        {Object.entries(SPECIAL_ORDER_STATUS_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t">
                    <Button variant="outline" size="sm" onClick={() => openEditDialog(order)}>
                      تعديل
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="gap-1">
                          <Trash2 size={14} />
                          حذف
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '20px' }}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>حذف الطلب الخاص</AlertDialogTitle>
                          <AlertDialogDescription>
                            هل أنت متأكد من حذف الطلب {order.orderNumber}؟
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel style={{ borderRadius: '10px' }}>إلغاء</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(order.id)}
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

      {filteredOrders.length === 0 && (
        <div className="admin-empty text-center py-12 text-muted-foreground">
          <ClipboardList size={48} className="mx-auto mb-4 opacity-50" />
          <p>لا يوجد طلبات خاصة</p>
        </div>
      )}
    </div>
  );
};

export default SpecialOrders;
