import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, Users, Phone, MapPin, FileText, ShoppingBag, Eye, X, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { useCustomers, Customer } from '@/hooks/useCustomers';
import { useAdminOrders } from '@/hooks/useOrders';
import { useRegisteredUsers } from '@/hooks/useRegisteredUsers';
import { IRAQI_PROVINCES, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/types';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const Customers = () => {
  const { toast } = useToast();
  const { customers, loading, addCustomer, updateCustomer, deleteCustomer } = useCustomers();
  const { orders, loading: ordersLoading } = useAdminOrders();
  const { users: registeredUsers, loading: usersLoading } = useRegisteredUsers();
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showOrdersSheet, setShowOrdersSheet] = useState(false);
  const [activeTab, setActiveTab] = useState('customers');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    province: '',
    notes: '',
  });

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.includes(searchQuery) ||
      c.phone.includes(searchQuery) ||
      c.address?.includes(searchQuery)
  );

  // Get orders for a specific customer by phone number
  const getCustomerOrders = (phone: string) => {
    return orders.filter(order => order.customerPhone === phone);
  };

  const resetForm = () => {
    setFormData({ name: '', phone: '', address: '', province: '', notes: '' });
    setEditingCustomer(null);
  };

  const openAddDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      phone: customer.phone,
      address: customer.address || '',
      province: customer.province || '',
      notes: customer.notes || '',
    });
    setIsDialogOpen(true);
  };

  const openOrdersSheet = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowOrdersSheet(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال الاسم ورقم الهاتف',
        variant: 'destructive',
      });
      return;
    }

    if (editingCustomer) {
      const result = await updateCustomer(editingCustomer.id, formData);
      if (result.success) {
        toast({ title: 'تم تحديث بيانات الزبون' });
        setIsDialogOpen(false);
        resetForm();
      }
    } else {
      const result = await addCustomer(formData);
      if (result.success) {
        toast({ title: 'تم إضافة الزبون بنجاح' });
        setIsDialogOpen(false);
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    const result = await deleteCustomer(id);
    if (result.success) {
      toast({ title: 'تم حذف الزبون' });
    }
  };

  if (loading && customers.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const customerOrders = selectedCustomer ? getCustomerOrders(selectedCustomer.phone) : [];

  return (
    <div>
      {/* Header */}
      <div className="admin-heading flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="flex items-center gap-3">
          <div
            className="p-3 bg-primary/10"
            style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
          >
            <Users size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">جهات الاتصال</h1>
            <p className="text-sm text-muted-foreground">{customers.length} زبون • {registeredUsers.length} مستخدم مسجل</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={openAddDialog}
              className="gap-2"
              style={{ borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%' }}
            >
              <Plus size={18} />
              إضافة زبون
            </Button>
          </DialogTrigger>
          <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-md" style={{ borderRadius: '25px' }}>
            <DialogHeader>
              <DialogTitle>
                {editingCustomer ? 'تعديل بيانات الزبون' : 'إضافة زبون جديد'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="name">الاسم *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="اسم الزبون"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              <div>
                <Label htmlFor="phone">رقم الهاتف *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="07xxxxxxxxx"
                  className="mt-1"
                  dir="ltr"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              <div>
                <Label htmlFor="province">المحافظة</Label>
                <Select
                  value={formData.province}
                  onValueChange={(value) => setFormData({ ...formData, province: value })}
                >
                  <SelectTrigger className="mt-1" style={{ borderRadius: '15px' }}>
                    <SelectValue placeholder="اختر المحافظة" />
                  </SelectTrigger>
                  <SelectContent style={{ borderRadius: '15px' }}>
                    {Object.keys(IRAQI_PROVINCES).map((prov) => (
                      <SelectItem key={prov} value={prov}>
                        {prov}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="address">العنوان</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="العنوان التفصيلي"
                  className="mt-1"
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

              <Button
                onClick={handleSubmit}
                className="w-full"
                style={{ borderRadius: '15px' }}
              >
                {editingCustomer ? 'تحديث' : 'إضافة'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabs */}
      <Tabs dir="rtl" value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md" style={{ borderRadius: '20px' }}>
          <TabsTrigger value="customers" className="gap-2" style={{ borderRadius: '15px' }}>
            <Users size={16} />
            الزبائن ({customers.length})
          </TabsTrigger>
          <TabsTrigger value="registered" className="gap-2" style={{ borderRadius: '15px' }}>
            <UserCheck size={16} />
            المستخدمين ({registeredUsers.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="mt-6">
          {/* Search */}
          <div className="relative mb-6">
            <Search
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              size={18}
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="بحث بالاسم أو رقم الهاتف..." placeholder="بحث بالاسم أو رقم الهاتف..."
              className="pr-10"
              style={{ borderRadius: '15px' }}
            />
          </div>

          {/* Customers List */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredCustomers.map((customer) => {
          const customerOrdersCount = getCustomerOrders(customer.phone).length;
          return (
            <Card key={customer.id} style={{ borderRadius: '20px' }}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-lg">{customer.name}</h3>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                      <Phone size={14} />
                      <span dir="ltr">{customer.phone}</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEditDialog(customer)}
                    >
                      <Pencil size={14} />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '20px' }}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>حذف الزبون</AlertDialogTitle>
                          <AlertDialogDescription>
                            هل أنت متأكد من حذف هذا الزبون؟
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel style={{ borderRadius: '10px' }}>
                            إلغاء
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(customer.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            style={{ borderRadius: '10px' }}
                          >
                            حذف
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                {customer.province && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                    <MapPin size={14} />
                    <span>{customer.province}</span>
                    {customer.address && <span>- {customer.address}</span>}
                  </div>
                )}

                <div className="flex items-center justify-between mt-3 pt-3 border-t">
                  <Badge variant="secondary" style={{ borderRadius: '10px' }}>
                    <ShoppingBag size={12} className="ml-1" />
                    {customerOrdersCount} طلب
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    style={{ borderRadius: '10px' }}
                    onClick={() => openOrdersSheet(customer)}
                  >
                    <Eye size={14} />
                    عرض الطلبات
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
          </div>

          {filteredCustomers.length === 0 && (
            <div className="admin-empty text-center py-12 text-muted-foreground">
              <Users size={48} className="mx-auto mb-4 opacity-50" />
              <p>لا يوجد زبائن</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="registered" className="mt-6">
          {usersLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {registeredUsers.map((user) => {
                const userOrders = orders.filter(o => o.customerPhone === user.phone);
                const deliveredOrders = userOrders.filter(o => o.status === 'delivered');
                const totalSpent = deliveredOrders.reduce((sum, o) => sum + o.totalPrice, 0);
                return (
                  <Card key={user.id} style={{ borderRadius: '20px' }}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div 
                          className="w-12 h-12 bg-primary/10 flex items-center justify-center"
                          style={{ borderRadius: '50%' }}
                        >
                          {user.avatarUrl ? (
                            <img src={user.avatarUrl} alt="" className="w-12 h-12 object-cover" style={{ borderRadius: '50%' }} />
                          ) : (
                            <UserCheck size={24} className="text-primary" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{user.fullName || 'بدون اسم'}</h3>
                          {user.phone && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Phone size={14} />
                              <span dir="ltr">{user.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-1 text-sm text-muted-foreground mb-3">
                        <div>تاريخ التسجيل: {Number.isFinite(user.createdAt.getTime()) ? format(user.createdAt, 'dd MMM yyyy', { locale: ar }) : '—'}</div>
                        {userOrders.length > 0 && (
                          <div>إجمالي المشتريات: {totalSpent.toLocaleString()} د.ع</div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t">
                        <Badge variant="secondary" style={{ borderRadius: '10px' }}>
                          <ShoppingBag size={12} className="ml-1" />
                          {userOrders.length} طلب
                        </Badge>
                        {user.phone && userOrders.length > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1"
                            style={{ borderRadius: '10px' }}
                            onClick={() => {
                              setSelectedCustomer({
                                id: user.id,
                                name: user.fullName || 'بدون اسم',
                                phone: user.phone || '',
                                createdAt: user.createdAt,
                              });
                              setShowOrdersSheet(true);
                            }}
                          >
                            <Eye size={14} />
                            عرض الطلبات
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {!usersLoading && registeredUsers.length === 0 && (
            <div className="admin-empty text-center py-12 text-muted-foreground">
              <UserCheck size={48} className="mx-auto mb-4 opacity-50" />
              <p>لا يوجد مستخدمين مسجلين</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Customer Orders Sheet */}
      <Sheet open={showOrdersSheet} onOpenChange={setShowOrdersSheet}>
        <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="mb-6">
            <SheetTitle className="flex items-center gap-2">
              <ShoppingBag size={20} />
              طلبات {selectedCustomer?.name}
            </SheetTitle>
          </SheetHeader>

          {ordersLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : customerOrders.length === 0 ? (
            <div className="admin-empty text-center py-12 text-muted-foreground">
              <ShoppingBag size={48} className="mx-auto mb-4 opacity-50" />
              <p>لا توجد طلبات لهذا الزبون</p>
            </div>
          ) : (
            <div className="space-y-4">
              {customerOrders.map((order) => (
                <Card key={order.id} style={{ borderRadius: '15px' }}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-bold text-sm">#{order.id}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(order.createdAt, 'dd MMM yyyy - hh:mm a', { locale: ar })}
                        </p>
                      </div>
                      <Badge className={ORDER_STATUS_COLORS[order.status]} style={{ borderRadius: '8px' }}>
                        {ORDER_STATUS_LABELS[order.status]}
                      </Badge>
                    </div>

                    <div className="space-y-2 mb-3">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span>
                            {item.product.name}
                            {item.selectedVariant && (
                              <span className="text-muted-foreground"> ({item.selectedVariant.name})</span>
                            )}
                            <span className="text-muted-foreground"> × {item.quantity}</span>
                          </span>
                          <span className="font-medium">
                            {((item.selectedVariant?.price || item.product.price) * item.quantity).toLocaleString()} د.ع
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t pt-3 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">التوصيل ({order.province})</span>
                        <span>{order.deliveryPrice.toLocaleString()} د.ع</span>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span>المجموع</span>
                        <span className="text-primary">{order.totalPrice.toLocaleString()} د.ع</span>
                      </div>
                    </div>

                    {order.notes && (
                      <div className="mt-3 p-2 bg-muted rounded-lg text-sm">
                        <span className="text-muted-foreground">ملاحظات: </span>
                        {order.notes}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default Customers;
