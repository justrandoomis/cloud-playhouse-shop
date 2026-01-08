import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  User, 
  MapPin, 
  Package, 
  Lock, 
  Camera, 
  ArrowRight, 
  Cloud,
  ChevronLeft,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';
import AddressManager from '@/components/AddressManager';
import SupportChat from '@/components/SupportChat';
import { useUserOrders } from '@/hooks/useOrders';
import { useToast } from '@/hooks/use-toast';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, Order } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

const Profile = () => {
  const { toast } = useToast();
  const { orders, loading: ordersLoading } = useUserOrders();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  // Get active tab from URL or default to 'profile'
  const activeTab = searchParams.get('tab') || 'profile';
  
  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };
  
  const [profileData, setProfileData] = useState({
    name: 'مستخدم Cute Smile',
    email: 'user@example.com',
    phone: '07xxxxxxxxx',
    avatar: '',
  });
  
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const userOrders = orders.slice(0, 10); // Show last 10 orders

  const handleSaveProfile = () => {
    toast({ title: 'تم حفظ البيانات بنجاح' });
  };

  const handleChangePassword = () => {
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      toast({ 
        title: 'خطأ', 
        description: 'يرجى ملء جميع الحقول',
        variant: 'destructive' 
      });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      toast({ 
        title: 'خطأ', 
        description: 'كلمة المرور الجديدة غير متطابقة',
        variant: 'destructive' 
      });
      return;
    }
    if (passwords.new.length < 6) {
      toast({ 
        title: 'خطأ', 
        description: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
        variant: 'destructive' 
      });
      return;
    }
    
    setPasswords({ current: '', new: '', confirm: '' });
    toast({ title: 'تم تغيير كلمة المرور بنجاح' });
  };

  const handleAvatarChange = () => {
    // Simulate avatar upload
    toast({ title: 'يرجى تسجيل الدخول لتغيير الصورة' });
  };

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 container mx-auto px-4 py-8">
        {/* Back button */}
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowRight size={20} />
          <span>العودة للرئيسية</span>
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <Cloud size={36} className="text-primary fill-primary/30" />
          <h1 className="text-3xl font-bold text-foreground">حسابي</h1>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList 
            className="grid w-full max-w-md grid-cols-3 bg-muted/50"
            style={{ borderRadius: '25px' }}
          >
            <TabsTrigger 
              value="profile" 
              className="gap-2 data-[state=active]:bg-card"
              style={{ borderRadius: '20px' }}
            >
              <User size={16} />
              <span className="hidden sm:inline">الملف الشخصي</span>
            </TabsTrigger>
            <TabsTrigger 
              value="orders" 
              className="gap-2 data-[state=active]:bg-card"
              style={{ borderRadius: '20px' }}
            >
              <Package size={16} />
              <span className="hidden sm:inline">طلباتي</span>
            </TabsTrigger>
            <TabsTrigger 
              value="addresses" 
              className="gap-2 data-[state=active]:bg-card"
              style={{ borderRadius: '20px' }}
            >
              <MapPin size={16} />
              <span className="hidden sm:inline">العناوين</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Profile Info */}
              <Card style={{ borderRadius: '25px' }}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User size={20} className="text-primary" />
                    المعلومات الشخصية
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Avatar */}
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                      <Avatar className="w-24 h-24">
                        <AvatarImage src={profileData.avatar} />
                        <AvatarFallback 
                          className="bg-primary/10 text-primary text-2xl"
                          style={{ borderRadius: '60% 40% 55% 45% / 55% 50% 50% 45%' }}
                        >
                          {profileData.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <button 
                        onClick={handleAvatarChange}
                        className="absolute bottom-0 right-0 p-2 bg-primary text-primary-foreground rounded-full shadow-lg hover:scale-110 transition-transform"
                      >
                        <Camera size={14} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="name">الاسم الكامل</Label>
                    <Input
                      id="name"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      className="mt-1"
                      style={{ borderRadius: '15px' }}
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">البريد الإلكتروني</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      className="mt-1"
                      dir="ltr"
                      style={{ borderRadius: '15px' }}
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">رقم الهاتف</Label>
                    <Input
                      id="phone"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="mt-1"
                      dir="ltr"
                      style={{ borderRadius: '15px' }}
                    />
                  </div>

                  <Button 
                    onClick={handleSaveProfile} 
                    className="w-full"
                    style={{ borderRadius: '20px' }}
                  >
                    حفظ التغييرات
                  </Button>
                </CardContent>
              </Card>

              {/* Change Password */}
              <Card style={{ borderRadius: '25px' }}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock size={20} className="text-primary" />
                    تغيير كلمة المرور
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="current-password">كلمة المرور الحالية</Label>
                    <div className="relative mt-1">
                      <Input
                        id="current-password"
                        type={showPasswords.current ? 'text' : 'password'}
                        value={passwords.current}
                        onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                        dir="ltr"
                        style={{ borderRadius: '15px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="new-password">كلمة المرور الجديدة</Label>
                    <div className="relative mt-1">
                      <Input
                        id="new-password"
                        type={showPasswords.new ? 'text' : 'password'}
                        value={passwords.new}
                        onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                        dir="ltr"
                        style={{ borderRadius: '15px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="confirm-password">تأكيد كلمة المرور</Label>
                    <div className="relative mt-1">
                      <Input
                        id="confirm-password"
                        type={showPasswords.confirm ? 'text' : 'password'}
                        value={passwords.confirm}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                        dir="ltr"
                        style={{ borderRadius: '15px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <Button 
                    onClick={handleChangePassword} 
                    variant="outline"
                    className="w-full"
                    style={{ borderRadius: '20px' }}
                  >
                    تغيير كلمة المرور
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders">
            <Card style={{ borderRadius: '25px' }}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package size={20} className="text-primary" />
                  طلباتي ({userOrders.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {ordersLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="animate-spin text-primary" size={40} />
                  </div>
                ) : userOrders.length === 0 ? (
                  <div className="text-center py-12">
                    <Package size={48} className="text-muted-foreground mx-auto mb-4 opacity-50" />
                    <p className="text-muted-foreground mb-4">لا توجد طلبات حتى الآن</p>
                    <Link to="/">
                      <Button style={{ borderRadius: '20px' }}>تصفح المنتجات</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userOrders.map((order) => (
                      <Card 
                        key={order.id}
                        className="overflow-hidden"
                        style={{ borderRadius: '20px' }}
                      >
                        <CardContent className="p-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <span className="font-bold">#{order.id}</span>
                                <span 
                                  className={`text-xs px-3 py-1 ${ORDER_STATUS_COLORS[order.status]}`}
                                  style={{ borderRadius: '20px' }}
                                >
                                  {ORDER_STATUS_LABELS[order.status]}
                                </span>
                              </div>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span>{order.items.length} منتجات</span>
                                <span>{order.totalPrice.toLocaleString()} د.ع</span>
                                <span>
                                  {formatDistanceToNow(order.createdAt, { addSuffix: true, locale: ar })}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground mt-2">
                                <MapPin size={14} className="inline ml-1" />
                                {order.customerAddress}
                              </p>
                            </div>
                            
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="gap-2 shrink-0"
                              style={{ borderRadius: '15px' }}
                              onClick={() => setSelectedOrder(order)}
                            >
                              تفاصيل الطلب
                              <ChevronLeft size={16} />
                            </Button>
                          </div>

                          {/* Order Items Preview */}
                          <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
                            {order.items.slice(0, 4).map((item, index) => (
                              <img 
                                key={index}
                                src={item.product.image}
                                alt={item.product.name}
                                className="w-14 h-14 object-cover shrink-0"
                                style={{ borderRadius: '12px' }}
                              />
                            ))}
                            {order.items.length > 4 && (
                              <div 
                                className="w-14 h-14 bg-muted flex items-center justify-center shrink-0"
                                style={{ borderRadius: '12px' }}
                              >
                                <span className="text-sm text-muted-foreground">
                                  +{order.items.length - 4}
                                </span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Addresses Tab */}
          <TabsContent value="addresses">
            <Card style={{ borderRadius: '25px' }}>
              <CardContent className="p-6">
                <AddressManager />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Order Details Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent 
            className="max-w-lg"
            style={{ borderRadius: '25px' }}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Package size={20} className="text-primary" />
                تفاصيل الطلب #{selectedOrder?.id}
              </DialogTitle>
            </DialogHeader>

            {selectedOrder && (
              <div className="space-y-4">
                <div 
                  className="bg-secondary/50 p-4"
                  style={{ borderRadius: '15px' }}
                >
                  <h4 className="font-bold mb-2">معلومات الشحن</h4>
                  <p>{selectedOrder.customerName}</p>
                  <p className="text-muted-foreground">{selectedOrder.customerPhone}</p>
                  <p className="text-muted-foreground">{selectedOrder.customerAddress}</p>
                </div>

                <div>
                  <h4 className="font-bold mb-2">المنتجات</h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {selectedOrder.items.map((item, index) => (
                      <div 
                        key={index}
                        className="flex items-center gap-3 bg-secondary/30 p-2"
                        style={{ borderRadius: '12px' }}
                      >
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-12 h-12 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-sm">{item.product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.quantity} × {item.product.price.toLocaleString()} د.ع
                          </p>
                        </div>
                        <span className="font-bold text-sm">{(item.quantity * item.product.price).toLocaleString()} د.ع</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">التوصيل</span>
                    <span>{selectedOrder.deliveryPrice.toLocaleString()} د.ع</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold">
                    <span>المجموع الكلي</span>
                    <span className="text-primary">{selectedOrder.totalPrice.toLocaleString()} د.ع</span>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>

      <SupportChat />
    </div>
  );
};

export default Profile;