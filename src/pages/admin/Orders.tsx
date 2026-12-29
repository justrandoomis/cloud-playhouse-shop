import { useState, useCallback } from 'react';
import { Cloud, Search, Eye, Trash2, ShoppingBag, Loader2, Edit, Plus, Minus, X, PackagePlus, Copy, Check } from 'lucide-react';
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
import { Order, OrderStatus, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, IRAQI_PROVINCES, Product, CartItem, ProductVariant } from '@/types';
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
    deliveryPrice: 0,
  });
  const [editItems, setEditItems] = useState<CartItem[]>([]);
  const [editProductSearch, setEditProductSearch] = useState('');
  const [showEditProductSearch, setShowEditProductSearch] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = useCallback((text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast({ title: 'تم النسخ', description: text, duration: 1500 });
    setTimeout(() => setCopiedField(null), 2000);
  }, [toast]);

  const editFilteredProducts = products.filter(p => 
    p.name.includes(editProductSearch) || p.category.includes(editProductSearch)
  ).slice(0, 5);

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
    } catch (err) {
      toast({ title: 'خطأ', description: err instanceof Error ? err.message : String(err), variant: 'destructive' });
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
      deliveryPrice: order.deliveryPrice,
    });
    setEditItems(order.items.map(item => ({ ...item })));
    setEditProductSearch('');
    setShowEditProductSearch(false);
  };

  const handleSaveEdit = async () => {
    if (!editingOrder) return;
    
    const editSubtotal = editItems.reduce((sum, item) => {
      const price = item.selectedVariant?.price ?? item.product.price;
      return sum + price * item.quantity;
    }, 0);
    const editTotalCost = editItems.reduce((sum, item) => {
      const cost = item.selectedVariant?.cost ?? item.product.cost;
      return sum + cost * item.quantity;
    }, 0);
    const totalPrice = editSubtotal + editForm.deliveryPrice;

    // Calculate stock differences between old and new items
    const oldItemsMap = new Map<string, number>();
    for (const item of editingOrder.items) {
      const key = item.selectedVariant ? `${item.product.id}:${item.selectedVariant.id}` : item.product.id;
      oldItemsMap.set(key, (oldItemsMap.get(key) || 0) + item.quantity);
    }

    const newItemsMap = new Map<string, { quantity: number; productId: string; variantId?: string }>();
    for (const item of editItems) {
      const key = item.selectedVariant ? `${item.product.id}:${item.selectedVariant.id}` : item.product.id;
      const existing = newItemsMap.get(key);
      newItemsMap.set(key, {
        quantity: (existing?.quantity || 0) + item.quantity,
        productId: item.product.id,
        variantId: item.selectedVariant?.id,
      });
    }

    // Restore stock for removed/reduced items
    for (const [key, oldQty] of oldItemsMap) {
      const newQty = newItemsMap.get(key)?.quantity || 0;
      if (oldQty > newQty) {
        const diff = oldQty - newQty;
        const [productId, variantId] = key.split(':');
        const { data: productData } = await supabase
          .from('products')
          .select('stock, variants')
          .eq('id', productId)
          .single();
        if (productData) {
          if (variantId && Array.isArray(productData.variants)) {
            const updatedVariants = productData.variants.map(v => {
              if (!v || typeof v !== 'object' || Array.isArray(v) || v.id !== variantId) return v;
              return { ...v, stock: (Number(v.stock) || 0) + diff };
            });
            await supabase.from('products').update({ variants: updatedVariants }).eq('id', productId);
          } else {
            await supabase.from('products').update({ stock: (productData.stock || 0) + diff }).eq('id', productId);
          }
        }
      }
    }

    // Deduct stock for added/increased items
    for (const [key, newData] of newItemsMap) {
      const oldQty = oldItemsMap.get(key) || 0;
      if (newData.quantity > oldQty) {
        const diff = newData.quantity - oldQty;
        await supabase.rpc('deduct_stock', {
          p_product_id: newData.productId,
          p_quantity: diff,
          p_variant_id: newData.variantId || null,
        });
      }
    }

    const success = await updateOrderDetails(editingOrder.id, {
      customerName: editForm.customerName,
      customerPhone: editForm.customerPhone,
      customerAddress: editForm.customerAddress,
      province: editForm.province,
      notes: editForm.notes,
      deliveryPrice: editForm.deliveryPrice,
      totalPrice,
      totalCost: editTotalCost,
      items: editItems,
    });

    if (success) {
      toast({ title: 'تم تحديث تفاصيل الطلب' });
      setEditingOrder(null);
    }
  };

  const updateEditItemPrice = (index: number, newPrice: number) => {
    setEditItems(prev => prev.map((item, i) => {
      if (i !== index) return item;
      if (item.selectedVariant) {
        return { ...item, selectedVariant: { ...item.selectedVariant, price: newPrice } };
      }
      return { ...item, product: { ...item.product, price: newPrice } };
    }));
  };

  const updateEditItemQuantity = (index: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      setEditItems(prev => prev.filter((_, i) => i !== index));
    } else {
      setEditItems(prev => prev.map((item, i) => i === index ? { ...item, quantity: newQuantity } : item));
    }
  };

  const removeEditItem = (index: number) => {
    setEditItems(prev => prev.filter((_, i) => i !== index));
  };

  const addProductToEditOrder = (product: Product, variant?: ProductVariant) => {
    const newItem: CartItem = {
      product,
      quantity: 1,
      selectedVariant: variant,
    };
    setEditItems(prev => [...prev, newItem]);
    setEditProductSearch('');
    setShowEditProductSearch(false);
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
      <div className="admin-heading flex items-center justify-between gap-3 mb-6">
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
            aria-label="بحث برقم الطلب أو اسم العميل..." placeholder="بحث برقم الطلب أو اسم العميل..."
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
                      <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }}>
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

                {/* Customer Info with individual copy buttons */}
                <div className="text-xs sm:text-sm text-muted-foreground space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-medium text-foreground">{order.customerName}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => copyToClipboard(order.customerName, `name-${order.id}`)}>
                      {copiedField === `name-${order.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <p>{order.customerPhone}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => copyToClipboard(order.customerPhone, `phone-${order.id}`)}>
                      {copiedField === `phone-${order.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate">{order.customerAddress}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => copyToClipboard(order.customerAddress, `addr-${order.id}`)}>
                      {copiedField === `addr-${order.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-bold text-primary">{order.totalPrice.toLocaleString()} د.ع</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => copyToClipboard(`${order.totalPrice.toLocaleString()} د.ع`, `price-${order.id}`)}>
                      {copiedField === `price-${order.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    </Button>
                  </div>
                </div>
                
                {/* Order Info Row */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm">
                  <span className="text-muted-foreground">
                    {format(new Date(order.createdAt), 'dd MMM yyyy', { locale: ar })}
                  </span>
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
        <div className="admin-empty text-center py-12">
          <Cloud size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
          <p className="text-muted-foreground">لا توجد طلبات</p>
        </div>
      )}

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent data-admin-dialog="" dir="rtl" lang="ar"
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
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold">معلومات العميل</h4>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 h-7 text-xs"
                    style={{ borderRadius: '12px' }}
                    onClick={() => copyToClipboard(
                      `${selectedOrder.customerName}\n${selectedOrder.customerPhone}\n${selectedOrder.customerAddress}`,
                      'all'
                    )}
                  >
                    {copiedField === 'all' ? <Check size={12} /> : <Copy size={12} />}
                    نسخ الكل
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between group">
                    <p className="font-medium">{selectedOrder.customerName}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6 opacity-60 hover:opacity-100" onClick={() => copyToClipboard(selectedOrder.customerName, 'name')}>
                      {copiedField === 'name' ? <Check size={12} className="text-success" /> : <Copy size={12} />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between group">
                    <p className="text-muted-foreground">{selectedOrder.customerPhone}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6 opacity-60 hover:opacity-100" onClick={() => copyToClipboard(selectedOrder.customerPhone, 'phone')}>
                      {copiedField === 'phone' ? <Check size={12} className="text-success" /> : <Copy size={12} />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between group">
                    <p className="text-muted-foreground text-sm">{selectedOrder.customerAddress}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6 opacity-60 hover:opacity-100 shrink-0" onClick={() => copyToClipboard(selectedOrder.customerAddress, 'address')}>
                      {copiedField === 'address' ? <Check size={12} className="text-success" /> : <Copy size={12} />}
                    </Button>
                  </div>
                </div>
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
                        <div className="flex items-center gap-2">
                          <p className="text-sm text-muted-foreground">
                            {item.quantity} × {item.product.price.toLocaleString()} د.ع
                          </p>
                          {(() => {
                            const matchedProduct = products.find(p => p.id === item.product.id);
                            const shelfCode = matchedProduct?.shelfCode;
                            return shelfCode ? (
                              <span className="text-xs px-1.5 py-0.5 bg-primary/10 text-primary font-mono font-bold" style={{ borderRadius: '6px' }}>
                                📍 {shelfCode}
                              </span>
                            ) : null;
                          })()}
                        </div>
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
        <DialogContent data-admin-dialog="" dir="rtl" lang="ar"
          className="max-w-2xl max-h-[90vh] overflow-y-auto"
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
              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>اسم العميل</Label>
                  <Input
                    value={editForm.customerName}
                    onChange={(e) => setEditForm({ ...editForm, customerName: e.target.value })}
                    className="mt-1"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
                <div>
                  <Label>رقم الهاتف</Label>
                  <Input
                    value={editForm.customerPhone}
                    onChange={(e) => setEditForm({ ...editForm, customerPhone: e.target.value })}
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>المحافظة</Label>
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
                  <Label>العنوان التفصيلي</Label>
                  <Input
                    value={editForm.customerAddress}
                    onChange={(e) => setEditForm({ ...editForm, customerAddress: e.target.value })}
                    className="mt-1"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              <div>
                <Label>ملاحظات</Label>
                <Textarea
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              {/* Order Items - Editable */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base font-bold">المنتجات</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowEditProductSearch(!showEditProductSearch)}
                    style={{ borderRadius: '15px' }}
                  >
                    <PackagePlus size={16} className="ml-1" />
                    إضافة منتج
                  </Button>
                </div>

                {/* Add Product Search */}
                {showEditProductSearch && (
                  <div className="relative mb-3">
                    <Input
                      value={editProductSearch}
                      onChange={(e) => setEditProductSearch(e.target.value)}
                      aria-label="بحث عن منتج لإضافته..." placeholder="بحث عن منتج لإضافته..."
                      style={{ borderRadius: '15px' }}
                      autoFocus
                    />
                    {editProductSearch && editFilteredProducts.length > 0 && (
                      <div 
                        className="absolute z-10 w-full mt-1 bg-card border border-border shadow-lg max-h-60 overflow-y-auto"
                        style={{ borderRadius: '15px' }}
                      >
                        {editFilteredProducts.map(product => (
                          <div key={product.id} className="border-b border-border/50 last:border-0">
                            {/* If product has variants, show each variant */}
                            {product.variants && product.variants.length > 0 ? (
                              product.variants.map(variant => (
                                <button
                                  key={variant.id}
                                  onClick={() => addProductToEditOrder(product, variant)}
                                  className="w-full text-right p-3 hover:bg-muted transition-colors flex items-center gap-3"
                                >
                                  <img src={variant.image || product.image} alt={product.name} className="w-10 h-10 object-cover rounded-lg" />
                                  <div className="flex-1">
                                    <p className="font-medium text-sm">{product.name}</p>
                                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                                      {variant.color && (
                                        <span className="inline-block w-3 h-3 rounded-full border border-border" style={{ backgroundColor: variant.color }} />
                                      )}
                                      {variant.name} - {variant.price.toLocaleString()} د.ع
                                    </p>
                                  </div>
                                  <span className="text-xs text-muted-foreground">مخزون: {variant.stock}</span>
                                </button>
                              ))
                            ) : (
                              <button
                                onClick={() => addProductToEditOrder(product)}
                                className="w-full text-right p-3 hover:bg-muted transition-colors flex items-center gap-3"
                              >
                                <img src={product.image} alt={product.name} className="w-10 h-10 object-cover rounded-lg" />
                                <div className="flex-1">
                                  <p className="font-medium text-sm">{product.name}</p>
                                  <p className="text-xs text-primary">{product.price.toLocaleString()} د.ع</p>
                                </div>
                                <span className="text-xs text-muted-foreground">مخزون: {product.stock}</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Items List */}
                <div className="space-y-2">
                  {editItems.map((item, index) => {
                    const itemPrice = item.selectedVariant?.price ?? item.product.price;
                    return (
                      <div 
                        key={`${item.product.id}-${item.selectedVariant?.id || 'default'}-${index}`}
                        className="bg-secondary/30 p-3"
                        style={{ borderRadius: '12px' }}
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={item.selectedVariant?.image || item.product.image}
                            alt={item.product.name}
                            className="w-12 h-12 object-cover rounded-lg shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{item.product.name}</p>
                            {item.selectedVariant && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                {item.selectedVariant.color && (
                                  <span className="inline-block w-2.5 h-2.5 rounded-full border border-border" style={{ backgroundColor: item.selectedVariant.color }} />
                                )}
                                {item.selectedVariant.name}
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive shrink-0"
                            onClick={() => removeEditItem(index)}
                          >
                            <X size={14} />
                          </Button>
                        </div>
                        
                        {/* Price and quantity row */}
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex-1">
                            <Label className="text-xs text-muted-foreground">السعر</Label>
                            <Input
                              type="number"
                              value={itemPrice}
                              onChange={(e) => updateEditItemPrice(index, Number(e.target.value))}
                              className="h-8 text-sm mt-0.5"
                              style={{ borderRadius: '10px' }}
                              dir="ltr"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">الكمية</Label>
                            <div className="flex items-center gap-1 mt-0.5">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8 rounded-full"
                                onClick={() => updateEditItemQuantity(index, item.quantity - 1)}
                              >
                                <Minus size={12} />
                              </Button>
                              <span className="w-8 text-center font-bold text-sm">{item.quantity}</span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8 rounded-full"
                                onClick={() => updateEditItemQuantity(index, item.quantity + 1)}
                              >
                                <Plus size={12} />
                              </Button>
                            </div>
                          </div>
                          <div className="text-left shrink-0">
                            <Label className="text-xs text-muted-foreground">الإجمالي</Label>
                            <p className="font-bold text-sm text-primary mt-0.5">
                              {(itemPrice * item.quantity).toLocaleString()} د.ع
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Price - Editable */}
              <div>
                <Label>تكلفة التوصيل</Label>
                <Input
                  type="number"
                  value={editForm.deliveryPrice}
                  onChange={(e) => setEditForm({ ...editForm, deliveryPrice: Number(e.target.value) })}
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                  dir="ltr"
                />
              </div>

              {/* Order Summary */}
              <div className="bg-secondary/50 p-4 space-y-2" style={{ borderRadius: '15px' }}>
                <h4 className="font-bold text-sm mb-2">ملخص الطلب</h4>
                {(() => {
                  const editSubtotal = editItems.reduce((sum, item) => {
                    const price = item.selectedVariant?.price ?? item.product.price;
                    return sum + price * item.quantity;
                  }, 0);
                  const editTotalCost = editItems.reduce((sum, item) => {
                    const cost = item.selectedVariant?.cost ?? item.product.cost;
                    return sum + cost * item.quantity;
                  }, 0);
                  const editTotal = editSubtotal + editForm.deliveryPrice;
                  const editProfit = editTotal - editForm.deliveryPrice - editTotalCost;
                  return (
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between text-muted-foreground">
                        <span>المجموع الفرعي</span>
                        <span>{editSubtotal.toLocaleString()} د.ع</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>تكلفة المنتجات</span>
                        <span>{editTotalCost.toLocaleString()} د.ع</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>التوصيل</span>
                        <span>{editForm.deliveryPrice === 0 ? 'مجاني' : `${editForm.deliveryPrice.toLocaleString()} د.ع`}</span>
                      </div>
                      <div className="flex justify-between text-success">
                        <span>الربح</span>
                        <span>{editProfit.toLocaleString()} د.ع</span>
                      </div>
                      <div className="flex justify-between font-bold text-foreground border-t pt-2 mt-1">
                        <span>المجموع الكلي</span>
                        <span className="text-primary">{editTotal.toLocaleString()} د.ع</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <Button 
                onClick={handleSaveEdit}
                className="w-full"
                disabled={editItems.length === 0}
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
        <DialogContent data-admin-dialog="" dir="rtl" lang="ar"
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
                  aria-label="بحث عن زبون بالاسم أو الهاتف..." placeholder="بحث عن زبون بالاسم أو الهاتف..."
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
                  aria-label="بحث عن منتج..." placeholder="بحث عن منتج..."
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
