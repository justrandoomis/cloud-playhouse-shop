import { useState } from 'react';
import { Cloud, Search, Eye, Trash2, ShoppingBag, Loader2, Edit, Plus, Minus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAdminOrders } from '@/hooks/useOrders';
import { useProducts } from '@/hooks/useProducts';
import { useCustomers } from '@/hooks/useCustomers';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { supabase } from '@/integrations/supabase/client';
import { Order, OrderStatus, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, IRAQI_PROVINCES, Product } from '@/types';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface ManualOrderItem {
  product: Product;
  quantity: number;
}

const Orders = () => {
  const { toast } = useToast();
  const { orders, loading, updateOrderStatus, deleteOrder, updateOrderDetails, refetch } = useAdminOrders();
  const { products } = useProducts(true);
  const { customers } = useCustomers();
  const { deliveryPrices } = useDeliveryPrices();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editForm, setEditForm] = useState({
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    province: '',
    notes: '',
  });

  // Manual order state
  const [showManualOrder, setShowManualOrder] = useState(false);
  const [manualOrderItems, setManualOrderItems] = useState<ManualOrderItem[]>([]);
  const [manualOrderForm, setManualOrderForm] = useState({
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    province: '',
    notes: '',
  });
  const [productSearch, setProductSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredProducts = products.filter(p => 
    p.name.includes(productSearch) || p.category.includes(productSearch)
  ).slice(0, 5);

  const filteredCustomers = customers.filter(c =>
    c.name.includes(customerSearch) || c.phone.includes(customerSearch)
  ).slice(0, 5);

  const addProductToOrder = (product: Product) => {
    const existing = manualOrderItems.find(item => item.product.id === product.id);
    if (existing) {
      setManualOrderItems(prev => prev.map(item =>
        item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setManualOrderItems(prev => [...prev, { product, quantity: 1 }]);
    }
    setProductSearch('');
  };

  const updateItemQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setManualOrderItems(prev => prev.filter(item => item.product.id !== productId));
    } else {
      setManualOrderItems(prev => prev.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      ));
    }
  };

  const selectCustomer = (customer: typeof customers[0]) => {
    setManualOrderForm({
      ...manualOrderForm,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: customer.address || '',
      province: customer.province || '',
    });
    setCustomerSearch('');
  };

  const calculateSubtotal = () => {
    return manualOrderItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  };

  const calculateTotalCost = () => {
    return manualOrderItems.reduce((sum, item) => sum + (item.product.cost * item.quantity), 0);
  };

  const getDeliveryPrice = () => {
    const delivery = deliveryPrices.find(d => d.province === manualOrderForm.province);
    return delivery?.price || 0;
  };

  const handleSubmitManualOrder = async () => {
    if (!manualOrderForm.customerName || !manualOrderForm.customerPhone || !manualOrderForm.province) {
      toast({ title: 'خطأ', description: 'يرجى ملء جميع الحقول المطلوبة', variant: 'destructive' });
      return;
    }

    if (manualOrderItems.length === 0) {
      toast({ title: 'خطأ', description: 'يرجى إضافة منتج واحد على الأقل', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    try {
      const orderNumber = `ORD-${Date.now()}`;
      const deliveryPrice = getDeliveryPrice();
      const subtotal = calculateSubtotal();
      const totalCost = calculateTotalCost();

      const orderItems = manualOrderItems.map(item => ({
        product: {
          id: item.product.id,
          name: item.product.name,
          price: item.product.price,
          cost: item.product.cost,
          image: item.product.image,
          category: item.product.category,
        },
        quantity: item.quantity,
      }));

      const { error } = await supabase.from('orders').insert({
        order_number: orderNumber,
        customer_name: manualOrderForm.customerName,
        customer_phone: manualOrderForm.customerPhone,
        customer_address: manualOrderForm.customerAddress,
        province: manualOrderForm.province,
        notes: manualOrderForm.notes,
        items: orderItems,
        total_price: subtotal + deliveryPrice,
        total_cost: totalCost,
        delivery_price: deliveryPrice,
        status: 'pending',
      });

      if (error) throw error;

      toast({ title: 'تم إنشاء الطلب بنجاح' });
      setShowManualOrder(false);
      setManualOrderItems([]);
      setManualOrderForm({
        customerName: '',
        customerPhone: '',
        customerAddress: '',
        province: '',
        notes: '',
      });
      refetch();
    } catch (err: any) {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.id.includes(searchQuery) ||
      order.customerName.includes(searchQuery) ||
      order.customerPhone.includes(searchQuery);
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    const success = await updateOrderStatus(orderId, newStatus);
    if (success) {
      toast({
        title: 'تم تحديث حالة الطلب',
        description: `الحالة الجديدة: ${ORDER_STATUS_LABELS[newStatus]}`,
      });
    }
  };

  const handleDelete = async (orderId: string) => {
    const success = await deleteOrder(orderId);
    if (success) {
      toast({ title: 'تم حذف الطلب' });
    }
  };

  const handleEditOrder = (order: Order) => {
    setEditingOrder(order);
    setEditForm({
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerAddress: order.customerAddress,
      province: order.province,
      notes: order.notes || '',
    });
  };

  const handleSaveEdit = async () => {
    if (!editingOrder) return;
    
    const success = await updateOrderDetails(editingOrder.id, {
      customerName: editForm.customerName,
      customerPhone: editForm.customerPhone,
      customerAddress: editForm.customerAddress,
      province: editForm.province,
      notes: editForm.notes,
    });

    if (success) {
      toast({ title: 'تم تحديث تفاصيل الطلب' });
      setEditingOrder(null);
    }
  };

  const statusOptions: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];

  if (loading && orders.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div 
            className="p-2 bg-primary/10"
            style={{
              borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%',
            }}
          >
            <ShoppingBag size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">إدارة الطلبات</h1>
            <p className="text-sm text-muted-foreground">{orders.length} طلب</p>
          </div>
        </div>
        <Button 
          onClick={() => setShowManualOrder(true)}
          style={{ borderRadius: '20px' }}
        >
          <Plus size={18} className="ml-2" />
          طلب جديد
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث برقم الطلب أو اسم العميل..."
            className="pr-10"
            style={{ borderRadius: '20px' }}
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as OrderStatus | 'all')}
        >
          <SelectTrigger 
            className="w-full sm:w-48"
            style={{ borderRadius: '20px' }}
          >
            <SelectValue placeholder="فلترة حسب الحالة" />
          </SelectTrigger>
          <SelectContent style={{ borderRadius: '15px' }}>
            <SelectItem value="all">جميع الحالات</SelectItem>
            {statusOptions.map((status) => (
              <SelectItem key={status} value={status}>
                {ORDER_STATUS_LABELS[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <Card style={{ borderRadius: '20px' }}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{orders.length}</p>
            <p className="text-sm text-muted-foreground">إجمالي الطلبات</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '20px' }}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-warning">{orders.filter(o => o.status === 'pending').length}</p>
            <p className="text-sm text-muted-foreground">قيد الانتظار</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '20px' }}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-success">{orders.filter(o => o.status === 'delivered').length}</p>
            <p className="text-sm text-muted-foreground">تم التوصيل</p>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '20px' }}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-destructive">{orders.filter(o => o.status === 'cancelled' || o.status === 'returned').length}</p>
            <p className="text-sm text-muted-foreground">ملغي / مرتجع</p>
          </CardContent>
        </Card>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.map((order) => (
          <Card 
            key={order.id} 
            className="overflow-hidden"
            style={{ borderRadius: '20px' }}
          >
            <CardContent className="p-3 sm:p-4">
              {/* Mobile Layout */}
              <div className="flex flex-col gap-3">
                {/* Order Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs text-muted-foreground truncate max-w-[120px] sm:max-w-none">{order.id.slice(0, 8)}...</span>
                      <Badge 
                        className={`${ORDER_STATUS_COLORS[order.status]} text-xs`}
                        style={{ borderRadius: '20px' }}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </Badge>
                    </div>
                    <h3 className="font-bold text-foreground text-sm sm:text-base">{order.customerName}</h3>
                  </div>
                  
                  {/* Action Buttons - Always visible */}
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setSelectedOrder(order)}
                      style={{ borderRadius: '10px' }}
                    >
                      <Eye size={16} />
                    </Button>

                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleEditOrder(order)}
                      style={{ borderRadius: '10px' }}
                    >
                      <Edit size={16} />
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="icon" 
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          style={{ borderRadius: '10px' }}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent style={{ borderRadius: '25px' }}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>حذف الطلب</AlertDialogTitle>
                          <AlertDialogDescription>
                            هل أنت متأكد من حذف الطلب؟
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel style={{ borderRadius: '15px' }}>إلغاء</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(order.id)}
                            className="bg-destructive hover:bg-destructive/90"
                            style={{ borderRadius: '15px' }}
                          >
                            حذف
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="text-xs sm:text-sm text-muted-foreground space-y-0.5">
                  <p>{order.customerPhone}</p>
                  <p className="truncate">{order.customerAddress}</p>
                </div>
                
                {/* Order Info Row */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm">
                  <span className="text-muted-foreground">
                    {format(new Date(order.createdAt), 'dd MMM yyyy', { locale: ar })}
                  </span>
                  <span className="font-bold text-primary">{order.totalPrice.toLocaleString()} د.ع</span>
                  <span className="text-success">ربح: {(order.totalPrice - order.deliveryPrice - order.totalCost).toLocaleString()} د.ع</span>
                </div>

                {/* Status Selector */}
                <Select
                  value={order.status}
                  onValueChange={(value) => handleStatusChange(order.id, value as OrderStatus)}
                >
                  <SelectTrigger 
                    className="w-full h-9 text-sm"
                    style={{ borderRadius: '15px' }}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent style={{ borderRadius: '15px' }}>
                    {statusOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {ORDER_STATUS_LABELS[status]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredOrders.length === 0 && (
        <div className="text-center py-12">
          <Cloud size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
          <p className="text-muted-foreground">لا توجد طلبات</p>
        </div>
      )}

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent 
          className="max-w-lg"
          style={{ borderRadius: '25px' }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Cloud size={20} className="text-primary fill-primary/20" />
              تفاصيل الطلب {selectedOrder?.id}
            </DialogTitle>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4">
              <div 
                className="bg-secondary/50 p-4"
                style={{ borderRadius: '15px' }}
              >
                <h4 className="font-bold mb-2">معلومات العميل</h4>
                <p>{selectedOrder.customerName}</p>
                <p className="text-muted-foreground">{selectedOrder.customerPhone}</p>
                <p className="text-muted-foreground">{selectedOrder.customerAddress}</p>
              </div>

              {selectedOrder.notes && (
                <div 
                  className="bg-warning/10 p-3 text-sm"
                  style={{ borderRadius: '12px' }}
                >
                  <h4 className="font-bold mb-1">📝 ملاحظات</h4>
                  <p className="text-muted-foreground">{selectedOrder.notes}</p>
                </div>
              )}

              <div>
                <h4 className="font-bold mb-2">المنتجات</h4>
                <div className="space-y-2">
                  {selectedOrder.items.map((item) => (
                    <div 
                      key={item.product.id} 
                      className="flex items-center gap-3 bg-secondary/30 p-2"
                      style={{ borderRadius: '12px' }}
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                      <div className="flex-1">
                        <p className="font-medium">{item.product.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} × {item.product.price.toLocaleString()} د.ع
                        </p>
                      </div>
                      <span className="font-bold">{(item.quantity * item.product.price).toLocaleString()} د.ع</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between">
                  <span>تكلفة المنتجات</span>
                  <span className="text-muted-foreground">{selectedOrder.totalCost.toLocaleString()} د.ع</span>
                </div>
                <div className="flex justify-between">
                  <span>سعر التوصيل</span>
                  <span className="text-muted-foreground">{selectedOrder.deliveryPrice.toLocaleString()} د.ع</span>
                </div>
                <div className="flex justify-between">
                  <span>الربح</span>
                  <span className="font-bold text-success">
                    {(selectedOrder.totalPrice - selectedOrder.deliveryPrice - selectedOrder.totalCost).toLocaleString()} د.ع
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-bold">المجموع الكلي</span>
                  <span className="font-bold text-primary">{selectedOrder.totalPrice.toLocaleString()} د.ع</span>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Order Dialog */}
      <Dialog open={!!editingOrder} onOpenChange={() => setEditingOrder(null)}>
        <DialogContent 
          className="max-w-lg"
          style={{ borderRadius: '25px' }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit size={20} className="text-primary" />
              تعديل الطلب {editingOrder?.id}
            </DialogTitle>
          </DialogHeader>

          {editingOrder && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="customerName">اسم العميل</Label>
                <Input
                  id="customerName"
                  value={editForm.customerName}
                  onChange={(e) => setEditForm({ ...editForm, customerName: e.target.value })}
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              <div>
                <Label htmlFor="customerPhone">رقم الهاتف</Label>
                <Input
                  id="customerPhone"
                  value={editForm.customerPhone}
                  onChange={(e) => setEditForm({ ...editForm, customerPhone: e.target.value })}
                  className="mt-1"
                  dir="ltr"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              <div>
                <Label htmlFor="province">المحافظة</Label>
                <Select
                  value={editForm.province}
                  onValueChange={(value) => setEditForm({ ...editForm, province: value })}
                >
                  <SelectTrigger className="mt-1" style={{ borderRadius: '15px' }}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent style={{ borderRadius: '15px' }}>
                    {Object.keys(IRAQI_PROVINCES).map((province) => (
                      <SelectItem key={province} value={province}>
                        {province}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="customerAddress">العنوان التفصيلي</Label>
                <Textarea
                  id="customerAddress"
                  value={editForm.customerAddress}
                  onChange={(e) => setEditForm({ ...editForm, customerAddress: e.target.value })}
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              <div>
                <Label htmlFor="notes">ملاحظات</Label>
                <Textarea
                  id="notes"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              {/* Order summary (read-only) */}
              <div className="bg-secondary/50 p-4" style={{ borderRadius: '15px' }}>
                <h4 className="font-bold mb-2 text-sm">ملخص الطلب (للعرض فقط)</h4>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex justify-between">
                    <span>تكلفة المنتجات</span>
                    <span>{editingOrder.totalCost.toLocaleString()} د.ع</span>
                  </div>
                  <div className="flex justify-between">
                    <span>سعر التوصيل</span>
                    <span>{editingOrder.deliveryPrice.toLocaleString()} د.ع</span>
                  </div>
                  <div className="flex justify-between font-bold text-foreground">
                    <span>المجموع الكلي</span>
                    <span>{editingOrder.totalPrice.toLocaleString()} د.ع</span>
                  </div>
                </div>
              </div>

              <Button 
                onClick={handleSaveEdit}
                className="w-full"
                style={{ borderRadius: '20px' }}
              >
                حفظ التغييرات
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Manual Order Dialog */}
      <Dialog open={showManualOrder} onOpenChange={setShowManualOrder}>
        <DialogContent 
          className="max-w-2xl max-h-[90vh] overflow-y-auto"
          style={{ borderRadius: '25px' }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus size={20} className="text-primary" />
              إنشاء طلب يدوي
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Customer Selection */}
            <div className="space-y-3">
              <Label>اختر زبون أو أدخل البيانات يدوياً</Label>
              <div className="relative">
                <Input
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="بحث عن زبون بالاسم أو الهاتف..."
                  style={{ borderRadius: '15px' }}
                />
                {customerSearch && filteredCustomers.length > 0 && (
                  <div 
                    className="absolute z-10 w-full mt-1 bg-card border border-border shadow-lg max-h-48 overflow-y-auto"
                    style={{ borderRadius: '15px' }}
                  >
                    {filteredCustomers.map(customer => (
                      <button
                        key={customer.id}
                        onClick={() => selectCustomer(customer)}
                        className="w-full text-right p-3 hover:bg-muted transition-colors border-b border-border/50 last:border-0"
                      >
                        <p className="font-medium">{customer.name}</p>
                        <p className="text-sm text-muted-foreground">{customer.phone}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Customer Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>اسم الزبون *</Label>
                <Input
                  value={manualOrderForm.customerName}
                  onChange={(e) => setManualOrderForm({ ...manualOrderForm, customerName: e.target.value })}
                  placeholder="الاسم الكامل"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>
              <div>
                <Label>رقم الهاتف *</Label>
                <Input
                  value={manualOrderForm.customerPhone}
                  onChange={(e) => setManualOrderForm({ ...manualOrderForm, customerPhone: e.target.value })}
                  placeholder="07xxxxxxxx"
                  dir="ltr"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>المحافظة *</Label>
                <Select
                  value={manualOrderForm.province}
                  onValueChange={(value) => setManualOrderForm({ ...manualOrderForm, province: value })}
                >
                  <SelectTrigger className="mt-1" style={{ borderRadius: '15px' }}>
                    <SelectValue placeholder="اختر المحافظة" />
                  </SelectTrigger>
                  <SelectContent style={{ borderRadius: '15px' }}>
                    {Object.keys(IRAQI_PROVINCES).map((province) => (
                      <SelectItem key={province} value={province}>
                        {province}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>العنوان التفصيلي</Label>
                <Input
                  value={manualOrderForm.customerAddress}
                  onChange={(e) => setManualOrderForm({ ...manualOrderForm, customerAddress: e.target.value })}
                  placeholder="أقرب نقطة دالة"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>
            </div>

            {/* Product Selection */}
            <div className="space-y-3">
              <Label>إضافة منتجات</Label>
              <div className="relative">
                <Input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="بحث عن منتج..."
                  style={{ borderRadius: '15px' }}
                />
                {productSearch && filteredProducts.length > 0 && (
                  <div 
                    className="absolute z-10 w-full mt-1 bg-card border border-border shadow-lg max-h-48 overflow-y-auto"
                    style={{ borderRadius: '15px' }}
                  >
                    {filteredProducts.map(product => (
                      <button
                        key={product.id}
                        onClick={() => addProductToOrder(product)}
                        className="w-full text-right p-3 hover:bg-muted transition-colors border-b border-border/50 last:border-0 flex items-center gap-3"
                      >
                        <img src={product.image} alt={product.name} className="w-10 h-10 object-cover rounded-lg" />
                        <div className="flex-1">
                          <p className="font-medium">{product.name}</p>
                          <p className="text-sm text-primary">{product.price.toLocaleString()} د.ع</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Order Items */}
              {manualOrderItems.length > 0 && (
                <div className="space-y-2 mt-4">
                  {manualOrderItems.map(item => (
                    <div 
                      key={item.product.id} 
                      className="flex items-center gap-3 bg-secondary/30 p-3"
                      style={{ borderRadius: '12px' }}
                    >
                      <img src={item.product.image} alt={item.product.name} className="w-12 h-12 object-cover rounded-lg" />
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.product.name}</p>
                        <p className="text-xs text-muted-foreground">{item.product.price.toLocaleString()} د.ع</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-full"
                          onClick={() => updateItemQuantity(item.product.id, item.quantity - 1)}
                        >
                          <Minus size={14} />
                        </Button>
                        <span className="w-8 text-center font-bold">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-full"
                          onClick={() => updateItemQuantity(item.product.id, item.quantity + 1)}
                        >
                          <Plus size={14} />
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => updateItemQuantity(item.product.id, 0)}
                      >
                        <X size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notes */}
            <div>
              <Label>ملاحظات</Label>
              <Textarea
                value={manualOrderForm.notes}
                onChange={(e) => setManualOrderForm({ ...manualOrderForm, notes: e.target.value })}
                placeholder="ملاحظات إضافية..."
                className="mt-1"
                style={{ borderRadius: '15px' }}
              />
            </div>

            {/* Order Summary */}
            {manualOrderItems.length > 0 && (
              <div 
                className="bg-secondary/50 p-4 space-y-2"
                style={{ borderRadius: '15px' }}
              >
                <div className="flex justify-between text-sm">
                  <span>المجموع الفرعي:</span>
                  <span>{calculateSubtotal().toLocaleString()} د.ع</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>التوصيل ({manualOrderForm.province || '---'}):</span>
                  <span>{getDeliveryPrice().toLocaleString()} د.ع</span>
                </div>
                <div className="flex justify-between font-bold border-t pt-2 mt-2">
                  <span>الإجمالي:</span>
                  <span className="text-primary">{(calculateSubtotal() + getDeliveryPrice()).toLocaleString()} د.ع</span>
                </div>
              </div>
            )}

            <Button
              onClick={handleSubmitManualOrder}
              disabled={isSubmitting || manualOrderItems.length === 0}
              className="w-full"
              style={{ borderRadius: '20px' }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="ml-2 animate-spin" />
                  جاري الإنشاء...
                </>
              ) : (
                'إنشاء الطلب'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Orders;
