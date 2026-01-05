import { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  Truck, 
  Tag, 
  Megaphone, 
  Bell, 
  Plus, 
  Trash2, 
  Save,
  Send,
  Users,
  User,
  Percent,
  Calendar,
  Image,
  Link,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { useStore } from '@/context/StoreContext';
import { useToast } from '@/hooks/use-toast';

interface Coupon {
  id: string;
  code: string;
  discount: number;
  type: 'percentage' | 'fixed';
  minOrder?: number;
  maxUses?: number;
  usedCount: number;
  expiresAt?: Date;
  isActive: boolean;
}

interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl?: string;
  isActive: boolean;
  order: number;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  target: 'all' | 'specific';
  targetUserId?: string;
  sentAt: Date;
  status: 'sent' | 'pending';
}

const Settings = () => {
  const { toast } = useToast();
  const { deliveryPrices, updateDeliveryPrice } = useStore();
  
  // Delivery State - Simplified
  const [baghdadPrice, setBaghdadPrice] = useState('5000');
  const [otherProvincesPrice, setOtherProvincesPrice] = useState('7000');

  // Coupons State
  const [coupons, setCoupons] = useState<Coupon[]>([
    { id: '1', code: 'WELCOME10', discount: 10, type: 'percentage', minOrder: 10000, usedCount: 5, isActive: true },
    { id: '2', code: 'FLAT5000', discount: 5000, type: 'fixed', usedCount: 12, isActive: true },
  ]);
  const [couponDialogOpen, setCouponDialogOpen] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discount: '',
    type: 'percentage' as 'percentage' | 'fixed',
    minOrder: '',
    maxUses: '',
  });

  // Banners State
  const [banners, setBanners] = useState<Banner[]>([
    { id: '1', title: 'عروض العيد', subtitle: 'خصم 30% على جميع الألعاب', imageUrl: 'https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=800', isActive: true, order: 1 },
  ]);
  const [bannerDialogOpen, setBannerDialogOpen] = useState(false);
  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    imageUrl: '',
    linkUrl: '',
  });

  // Notifications State
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationDialogOpen, setNotificationDialogOpen] = useState(false);
  const [newNotification, setNewNotification] = useState({
    title: '',
    message: '',
    target: 'all' as 'all' | 'specific',
    targetUserId: '',
  });

  // Delivery handlers
  const handleSaveDelivery = () => {
    // Update Baghdad
    updateDeliveryPrice('بغداد', parseInt(baghdadPrice) || 0);
    // Update all other provinces
    Object.keys(deliveryPrices).forEach(province => {
      if (province !== 'بغداد') {
        updateDeliveryPrice(province, parseInt(otherProvincesPrice) || 0);
      }
    });
    toast({ title: 'تم حفظ أسعار التوصيل بنجاح' });
  };

  // Coupon handlers
  const handleAddCoupon = () => {
    if (!newCoupon.code || !newCoupon.discount) {
      toast({ title: 'خطأ', description: 'يرجى ملء الحقول المطلوبة', variant: 'destructive' });
      return;
    }
    const coupon: Coupon = {
      id: Date.now().toString(),
      code: newCoupon.code.toUpperCase(),
      discount: parseFloat(newCoupon.discount),
      type: newCoupon.type,
      minOrder: newCoupon.minOrder ? parseFloat(newCoupon.minOrder) : undefined,
      maxUses: newCoupon.maxUses ? parseInt(newCoupon.maxUses) : undefined,
      usedCount: 0,
      isActive: true,
    };
    setCoupons(prev => [...prev, coupon]);
    setNewCoupon({ code: '', discount: '', type: 'percentage', minOrder: '', maxUses: '' });
    setCouponDialogOpen(false);
    toast({ title: 'تم إضافة الكوبون بنجاح' });
  };

  const toggleCouponStatus = (id: string) => {
    setCoupons(prev => prev.map(c => c.id === id ? { ...c, isActive: !c.isActive } : c));
  };

  const deleteCoupon = (id: string) => {
    setCoupons(prev => prev.filter(c => c.id !== id));
    toast({ title: 'تم حذف الكوبون' });
  };

  // Banner handlers
  const handleAddBanner = () => {
    if (!newBanner.title || !newBanner.imageUrl) {
      toast({ title: 'خطأ', description: 'يرجى ملء الحقول المطلوبة', variant: 'destructive' });
      return;
    }
    const banner: Banner = {
      id: Date.now().toString(),
      title: newBanner.title,
      subtitle: newBanner.subtitle || undefined,
      imageUrl: newBanner.imageUrl,
      linkUrl: newBanner.linkUrl || undefined,
      isActive: true,
      order: banners.length + 1,
    };
    setBanners(prev => [...prev, banner]);
    setNewBanner({ title: '', subtitle: '', imageUrl: '', linkUrl: '' });
    setBannerDialogOpen(false);
    toast({ title: 'تم إضافة الإعلان بنجاح' });
  };

  const toggleBannerStatus = (id: string) => {
    setBanners(prev => prev.map(b => b.id === id ? { ...b, isActive: !b.isActive } : b));
  };

  const deleteBanner = (id: string) => {
    setBanners(prev => prev.filter(b => b.id !== id));
    toast({ title: 'تم حذف الإعلان' });
  };

  // Notification handlers
  const handleSendNotification = () => {
    if (!newNotification.title || !newNotification.message) {
      toast({ title: 'خطأ', description: 'يرجى ملء الحقول المطلوبة', variant: 'destructive' });
      return;
    }
    const notification: Notification = {
      id: Date.now().toString(),
      title: newNotification.title,
      message: newNotification.message,
      target: newNotification.target,
      targetUserId: newNotification.targetUserId || undefined,
      sentAt: new Date(),
      status: 'sent',
    };
    setNotifications(prev => [notification, ...prev]);
    setNewNotification({ title: '', message: '', target: 'all', targetUserId: '' });
    setNotificationDialogOpen(false);
    toast({ title: 'تم إرسال الإشعار بنجاح' });
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div 
          className="p-3 bg-primary/10"
          style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
        >
          <SettingsIcon size={24} className="text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">الإعدادات</h1>
          <p className="text-sm text-muted-foreground">إدارة التوصيل والكوبونات والإعلانات والإشعارات</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="delivery" className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full" style={{ borderRadius: '20px' }}>
          <TabsTrigger value="delivery" className="gap-2" style={{ borderRadius: '15px' }}>
            <Truck size={16} />
            <span className="hidden sm:inline">التوصيل</span>
          </TabsTrigger>
          <TabsTrigger value="coupons" className="gap-2" style={{ borderRadius: '15px' }}>
            <Tag size={16} />
            <span className="hidden sm:inline">الكوبونات</span>
          </TabsTrigger>
          <TabsTrigger value="banners" className="gap-2" style={{ borderRadius: '15px' }}>
            <Megaphone size={16} />
            <span className="hidden sm:inline">الإعلانات</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2" style={{ borderRadius: '15px' }}>
            <Bell size={16} />
            <span className="hidden sm:inline">الإشعارات</span>
          </TabsTrigger>
        </TabsList>

        {/* Delivery Tab */}
        <TabsContent value="delivery">
          <Card style={{ borderRadius: '25px' }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck size={20} className="text-primary" />
                أسعار التوصيل
              </CardTitle>
              <CardDescription>
                تحديد سعر التوصيل لبغداد وباقي المحافظات
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                {/* Baghdad */}
                <div 
                  className="p-6 bg-primary/5 border-2 border-primary/20"
                  style={{ borderRadius: '20px' }}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-primary/20 flex items-center justify-center" style={{ borderRadius: '50%' }}>
                      <Truck size={24} className="text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">بغداد</h3>
                      <p className="text-sm text-muted-foreground">العاصمة</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={baghdadPrice}
                      onChange={(e) => setBaghdadPrice(e.target.value)}
                      className="text-center text-lg font-bold"
                      dir="ltr"
                      style={{ borderRadius: '15px' }}
                    />
                    <span className="text-muted-foreground font-medium">د.ع</span>
                  </div>
                </div>

                {/* Other Provinces */}
                <div 
                  className="p-6 bg-secondary/50 border-2 border-border"
                  style={{ borderRadius: '20px' }}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-muted flex items-center justify-center" style={{ borderRadius: '50%' }}>
                      <Truck size={24} className="text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">باقي المحافظات</h3>
                      <p className="text-sm text-muted-foreground">17 محافظة</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={otherProvincesPrice}
                      onChange={(e) => setOtherProvincesPrice(e.target.value)}
                      className="text-center text-lg font-bold"
                      dir="ltr"
                      style={{ borderRadius: '15px' }}
                    />
                    <span className="text-muted-foreground font-medium">د.ع</span>
                  </div>
                </div>
              </div>

              <Button onClick={handleSaveDelivery} className="w-full gap-2" style={{ borderRadius: '15px' }}>
                <Save size={18} />
                حفظ أسعار التوصيل
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Coupons Tab */}
        <TabsContent value="coupons">
          <Card style={{ borderRadius: '25px' }}>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Tag size={20} className="text-primary" />
                  كوبونات الخصم
                </CardTitle>
                <CardDescription>
                  إدارة كوبونات الخصم للعملاء
                </CardDescription>
              </div>
              <Dialog open={couponDialogOpen} onOpenChange={setCouponDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2" style={{ borderRadius: '15px' }}>
                    <Plus size={18} />
                    إضافة كوبون
                  </Button>
                </DialogTrigger>
                <DialogContent style={{ borderRadius: '25px' }}>
                  <DialogHeader>
                    <DialogTitle>إضافة كوبون جديد</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label>كود الكوبون *</Label>
                      <Input
                        value={newCoupon.code}
                        onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                        placeholder="WELCOME10"
                        className="mt-1"
                        style={{ borderRadius: '12px' }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>نوع الخصم</Label>
                        <Select
                          value={newCoupon.type}
                          onValueChange={(v: 'percentage' | 'fixed') => setNewCoupon({ ...newCoupon, type: v })}
                        >
                          <SelectTrigger className="mt-1" style={{ borderRadius: '12px' }}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent style={{ borderRadius: '12px' }}>
                            <SelectItem value="percentage">نسبة مئوية %</SelectItem>
                            <SelectItem value="fixed">مبلغ ثابت</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>قيمة الخصم *</Label>
                        <Input
                          type="number"
                          value={newCoupon.discount}
                          onChange={(e) => setNewCoupon({ ...newCoupon, discount: e.target.value })}
                          placeholder={newCoupon.type === 'percentage' ? '10' : '5000'}
                          className="mt-1"
                          dir="ltr"
                          style={{ borderRadius: '12px' }}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>الحد الأدنى للطلب</Label>
                        <Input
                          type="number"
                          value={newCoupon.minOrder}
                          onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: e.target.value })}
                          placeholder="اختياري"
                          className="mt-1"
                          dir="ltr"
                          style={{ borderRadius: '12px' }}
                        />
                      </div>
                      <div>
                        <Label>الحد الأقصى للاستخدام</Label>
                        <Input
                          type="number"
                          value={newCoupon.maxUses}
                          onChange={(e) => setNewCoupon({ ...newCoupon, maxUses: e.target.value })}
                          placeholder="غير محدود"
                          className="mt-1"
                          dir="ltr"
                          style={{ borderRadius: '12px' }}
                        />
                      </div>
                    </div>
                    <Button onClick={handleAddCoupon} className="w-full" style={{ borderRadius: '15px' }}>
                      إضافة الكوبون
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {coupons.map(coupon => (
                  <div 
                    key={coupon.id} 
                    className={`flex items-center justify-between p-4 border ${coupon.isActive ? 'bg-card' : 'bg-muted/50 opacity-60'}`}
                    style={{ borderRadius: '15px' }}
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className={`p-3 ${coupon.isActive ? 'bg-primary/10' : 'bg-muted'}`}
                        style={{ borderRadius: '12px' }}
                      >
                        <Percent size={20} className={coupon.isActive ? 'text-primary' : 'text-muted-foreground'} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold font-mono text-lg">{coupon.code}</span>
                          <Badge variant={coupon.isActive ? 'default' : 'secondary'}>
                            {coupon.isActive ? 'فعال' : 'معطل'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                          <span>
                            خصم {coupon.discount}{coupon.type === 'percentage' ? '%' : ' د.ع'}
                          </span>
                          {coupon.minOrder && <span>• الحد الأدنى: {coupon.minOrder.toLocaleString()}</span>}
                          <span>• استخدم {coupon.usedCount} مرة</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={coupon.isActive}
                        onCheckedChange={() => toggleCouponStatus(coupon.id)}
                      />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                            <Trash2 size={18} />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent style={{ borderRadius: '25px' }}>
                          <AlertDialogHeader>
                            <AlertDialogTitle>حذف الكوبون</AlertDialogTitle>
                            <AlertDialogDescription>
                              هل أنت متأكد من حذف كوبون "{coupon.code}"؟
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel style={{ borderRadius: '12px' }}>إلغاء</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => deleteCoupon(coupon.id)}
                              className="bg-destructive hover:bg-destructive/90"
                              style={{ borderRadius: '12px' }}
                            >
                              حذف
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ))}
                {coupons.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    لا توجد كوبونات
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Banners Tab */}
        <TabsContent value="banners">
          <Card style={{ borderRadius: '25px' }}>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Megaphone size={20} className="text-primary" />
                  إعلانات الصفحة الرئيسية
                </CardTitle>
                <CardDescription>
                  إدارة البانرات الإعلانية
                </CardDescription>
              </div>
              <Dialog open={bannerDialogOpen} onOpenChange={setBannerDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2" style={{ borderRadius: '15px' }}>
                    <Plus size={18} />
                    إضافة إعلان
                  </Button>
                </DialogTrigger>
                <DialogContent style={{ borderRadius: '25px' }}>
                  <DialogHeader>
                    <DialogTitle>إضافة إعلان جديد</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label>عنوان الإعلان *</Label>
                      <Input
                        value={newBanner.title}
                        onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                        placeholder="عروض العيد"
                        className="mt-1"
                        style={{ borderRadius: '12px' }}
                      />
                    </div>
                    <div>
                      <Label>العنوان الفرعي</Label>
                      <Input
                        value={newBanner.subtitle}
                        onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
                        placeholder="خصم 30% على جميع الألعاب"
                        className="mt-1"
                        style={{ borderRadius: '12px' }}
                      />
                    </div>
                    <div>
                      <Label>رابط الصورة *</Label>
                      <Input
                        value={newBanner.imageUrl}
                        onChange={(e) => setNewBanner({ ...newBanner, imageUrl: e.target.value })}
                        placeholder="https://..."
                        className="mt-1"
                        dir="ltr"
                        style={{ borderRadius: '12px' }}
                      />
                    </div>
                    <div>
                      <Label>رابط الإعلان (اختياري)</Label>
                      <Input
                        value={newBanner.linkUrl}
                        onChange={(e) => setNewBanner({ ...newBanner, linkUrl: e.target.value })}
                        placeholder="https://..."
                        className="mt-1"
                        dir="ltr"
                        style={{ borderRadius: '12px' }}
                      />
                    </div>
                    <Button onClick={handleAddBanner} className="w-full" style={{ borderRadius: '15px' }}>
                      إضافة الإعلان
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                {banners.map(banner => (
                  <Card 
                    key={banner.id} 
                    className={`overflow-hidden ${!banner.isActive && 'opacity-60'}`}
                    style={{ borderRadius: '20px' }}
                  >
                    <div className="relative aspect-video">
                      <img 
                        src={banner.imageUrl} 
                        alt={banner.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute bottom-3 right-3 left-3 text-white">
                        <h3 className="font-bold">{banner.title}</h3>
                        {banner.subtitle && <p className="text-sm opacity-80">{banner.subtitle}</p>}
                      </div>
                      <Badge 
                        className="absolute top-2 left-2"
                        variant={banner.isActive ? 'default' : 'secondary'}
                      >
                        {banner.isActive ? 'فعال' : 'معطل'}
                      </Badge>
                    </div>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={banner.isActive}
                            onCheckedChange={() => toggleBannerStatus(banner.id)}
                          />
                          <span className="text-sm text-muted-foreground">
                            {banner.isActive ? 'فعال' : 'معطل'}
                          </span>
                        </div>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                              <Trash2 size={18} />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent style={{ borderRadius: '25px' }}>
                            <AlertDialogHeader>
                              <AlertDialogTitle>حذف الإعلان</AlertDialogTitle>
                              <AlertDialogDescription>
                                هل أنت متأكد من حذف إعلان "{banner.title}"؟
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel style={{ borderRadius: '12px' }}>إلغاء</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => deleteBanner(banner.id)}
                                className="bg-destructive hover:bg-destructive/90"
                                style={{ borderRadius: '12px' }}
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
                {banners.length === 0 && (
                  <div className="col-span-2 text-center py-8 text-muted-foreground">
                    لا توجد إعلانات
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications">
          <Card style={{ borderRadius: '25px' }}>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Bell size={20} className="text-primary" />
                  إرسال الإشعارات
                </CardTitle>
                <CardDescription>
                  إرسال إشعارات للمستخدمين
                </CardDescription>
              </div>
              <Dialog open={notificationDialogOpen} onOpenChange={setNotificationDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2" style={{ borderRadius: '15px' }}>
                    <Send size={18} />
                    إرسال إشعار
                  </Button>
                </DialogTrigger>
                <DialogContent style={{ borderRadius: '25px' }}>
                  <DialogHeader>
                    <DialogTitle>إرسال إشعار جديد</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label>عنوان الإشعار *</Label>
                      <Input
                        value={newNotification.title}
                        onChange={(e) => setNewNotification({ ...newNotification, title: e.target.value })}
                        placeholder="عرض خاص!"
                        className="mt-1"
                        style={{ borderRadius: '12px' }}
                      />
                    </div>
                    <div>
                      <Label>نص الإشعار *</Label>
                      <Textarea
                        value={newNotification.message}
                        onChange={(e) => setNewNotification({ ...newNotification, message: e.target.value })}
                        placeholder="خصم 20% على جميع الألعاب..."
                        className="mt-1"
                        rows={3}
                        style={{ borderRadius: '12px' }}
                      />
                    </div>
                    <div>
                      <Label>إرسال إلى</Label>
                      <div className="flex gap-3 mt-2">
                        <Button
                          type="button"
                          variant={newNotification.target === 'all' ? 'default' : 'outline'}
                          className="flex-1 gap-2"
                          onClick={() => setNewNotification({ ...newNotification, target: 'all', targetUserId: '' })}
                          style={{ borderRadius: '12px' }}
                        >
                          <Users size={18} />
                          جميع المستخدمين
                        </Button>
                        <Button
                          type="button"
                          variant={newNotification.target === 'specific' ? 'default' : 'outline'}
                          className="flex-1 gap-2"
                          onClick={() => setNewNotification({ ...newNotification, target: 'specific' })}
                          style={{ borderRadius: '12px' }}
                        >
                          <User size={18} />
                          مستخدم معين
                        </Button>
                      </div>
                    </div>
                    {newNotification.target === 'specific' && (
                      <div>
                        <Label>رقم هاتف المستخدم</Label>
                        <Input
                          value={newNotification.targetUserId}
                          onChange={(e) => setNewNotification({ ...newNotification, targetUserId: e.target.value })}
                          placeholder="07xxxxxxxxx"
                          className="mt-1"
                          dir="ltr"
                          style={{ borderRadius: '12px' }}
                        />
                      </div>
                    )}
                    <Button onClick={handleSendNotification} className="w-full gap-2" style={{ borderRadius: '15px' }}>
                      <Send size={18} />
                      إرسال الإشعار
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {notifications.map(notification => (
                  <div 
                    key={notification.id}
                    className="flex items-start gap-4 p-4 bg-muted/30 border"
                    style={{ borderRadius: '15px' }}
                  >
                    <div className="p-2 bg-primary/10" style={{ borderRadius: '10px' }}>
                      {notification.target === 'all' ? (
                        <Users size={20} className="text-primary" />
                      ) : (
                        <User size={20} className="text-primary" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{notification.title}</span>
                        <Badge variant="outline" className="gap-1">
                          <CheckCircle size={12} className="text-success" />
                          تم الإرسال
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span>{notification.target === 'all' ? 'جميع المستخدمين' : `مستخدم: ${notification.targetUserId}`}</span>
                        <span>•</span>
                        <span>{notification.sentAt.toLocaleString('ar-IQ')}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    لم يتم إرسال أي إشعارات بعد
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Settings;
