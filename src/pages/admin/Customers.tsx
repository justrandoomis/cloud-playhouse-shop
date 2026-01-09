import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, Users, Phone, MapPin, FileText } from 'lucide-react';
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
import { useCustomers, Customer } from '@/hooks/useCustomers';
import { IRAQI_PROVINCES } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';

const Customers = () => {
  const { toast } = useToast();
  const { customers, loading, addCustomer, updateCustomer, deleteCustomer } = useCustomers();
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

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

  if (loading) {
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
            <Users size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">جهات الاتصال</h1>
            <p className="text-sm text-muted-foreground">{customers.length} زبون</p>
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
          <DialogContent className="max-w-md" style={{ borderRadius: '25px' }}>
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

      {/* Search */}
      <div className="relative mb-6">
        <Search
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          size={18}
        />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="بحث بالاسم أو رقم الهاتف..."
          className="pr-10"
          style={{ borderRadius: '15px' }}
        />
      </div>

      {/* Customers List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredCustomers.map((customer) => {
          const customerOrders = getCustomerOrders(customer.phone);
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
                      <AlertDialogContent style={{ borderRadius: '20px' }}>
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
                    <FileText size={12} className="ml-1" />
                    زبون
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredCustomers.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Users size={48} className="mx-auto mb-4 opacity-50" />
          <p>لا يوجد زبائن</p>
        </div>
      )}
    </div>
  );
};

export default Customers;
