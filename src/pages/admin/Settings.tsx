import { useState, useRef } from 'react';
import { IRAQI_PROVINCES } from '@/types';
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
  Upload,
  Loader2,
  Package,
  Copy,
  Pencil,
  Music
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
import { useToast } from '@/hooks/use-toast';
import { useBanners } from '@/hooks/useBanners';
import { useCoupons } from '@/hooks/useCoupons';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { useProducts } from '@/hooks/useProducts';
import { useImageUpload } from '@/hooks/useImageUpload';
import { useMusic } from '@/hooks/useMusic';
import { useNotifications } from '@/hooks/useNotifications';
import { supabase } from '@/integrations/supabase/client';
import { resolveNotificationRecipient } from '@/lib/notifications';
import { showBrowserNotification } from '@/lib/serviceWorker';
import { useDiscountTiers } from '@/hooks/useDiscountTiers';

// Removed local Notification interface - now using DB-backed notifications

const Settings = () => {
  const { toast } = useToast();
  const { banners, loading: bannersLoading, addBanner, updateBanner, deleteBanner: deleteBannerApi } = useBanners();
  const { coupons, loading: couponsLoading, addCoupon, updateCoupon, deleteCoupon: deleteCouponApi } = useCoupons();
  const { deliveryPrices, deliveryTiers, loading: deliveryLoading, updateDeliveryPrice, addDeliveryTier, deleteDeliveryTier, setProvinceException, removeProvinceException } = useDeliveryPrices();
  const { products } = useProducts(true);
  const { uploadImage, uploading } = useImageUpload();
  const { tracks, addTrack, deleteTrack, fetchTracks } = useMusic();
  const { notifications: dbNotifications, sendNotification, loading: notificationsLoading } = useNotifications(true);
  const { discountTiers: dTiers, addDiscountTier, deleteDiscountTier: deleteDiscTier } = useDiscountTiers();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const musicFileInputRef = useRef<HTMLInputElement>(null);
  
  // Delivery tier form
  const [newTierMin, setNewTierMin] = useState('');
  const [newTierPrice, setNewTierPrice] = useState('');
  // Province exception form
  const [exceptionProvince, setExceptionProvince] = useState('');
  const [exceptionPrice, setExceptionPrice] = useState('');
  // Discount tier form
  const [newDiscMin, setNewDiscMin] = useState('');
  const [newDiscPercent, setNewDiscPercent] = useState('');
  const [newDiscFixed, setNewDiscFixed] = useState('');

  // Coupons State
  const [couponDialogOpen, setCouponDialogOpen] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discount: '',
    type: 'percentage' as 'percentage' | 'fixed',
    minOrder: '',
    maxUses: '',
  });

  // Banners State
  const [bannerDialogOpen, setBannerDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<typeof banners[0] | null>(null);
  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    imageUrl: '',
    linkType: 'none' as 'none' | 'product' | 'coupon',
    linkProductId: '',
    couponCode: '',
  });

  // Notifications State
  const [notificationDialogOpen, setNotificationDialogOpen] = useState(false);
  const [sendingNotification, setSendingNotification] = useState(false);
  const [newNotification, setNewNotification] = useState({
    title: '',
    message: '',
    target: 'all' as 'all' | 'specific',
    phone: '',
  });

  // Music state
  const [newMusicTitle, setNewMusicTitle] = useState('');
  const [musicUploading, setMusicUploading] = useState(false);

  const handleMusicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setMusicUploading(true);
    const url = await uploadImage(file, 'music');
    if (url) {
      const result = await addTrack(newMusicTitle || file.name.replace('.mp3', ''), url);
      if (result.success) {
        toast({ title: 'تم إضافة المقطع الموسيقي بنجاح' });
        setNewMusicTitle('');
      }
    }
    setMusicUploading(false);
  };

  const handleDeleteMusic = async (id: string) => {
    const result = await deleteTrack(id);
    if (result.success) {
      toast({ title: 'تم حذف المقطع الموسيقي' });
    }
  };

  const handleAddTier = async () => {
    if (!newTierMin || !newTierPrice) {
      toast({ title: 'خطأ', description: 'يرجى ملء جميع الحقول', variant: 'destructive' });
      return;
    }
    const result = await addDeliveryTier(parseInt(newTierMin), parseInt(newTierPrice));
    if (result.success) {
      toast({ title: 'تم إضافة شريحة التوصيل' });
      setNewTierMin('');
      setNewTierPrice('');
    }
  };

  const handleAddException = async () => {
    if (!exceptionProvince || !exceptionPrice) {
      toast({ title: 'خطأ', description: 'يرجى اختيار المحافظة وتحديد السعر', variant: 'destructive' });
      return;
    }
    const result = await setProvinceException(exceptionProvince, parseInt(exceptionPrice), true);
    if (result.success) {
      toast({ title: 'تم إضافة استثناء المحافظة' });
      setExceptionProvince('');
      setExceptionPrice('');
    }
  };

  const handleAddCouponSubmit = async () => {
    if (!newCoupon.code || !newCoupon.discount) {
      toast({ title: 'خطأ', description: 'يرجى ملء الحقول المطلوبة', variant: 'destructive' });
      return;
    }
    const result = await addCoupon({
      code: newCoupon.code.toUpperCase(),
      discount: parseFloat(newCoupon.discount),
      type: newCoupon.type,
      minOrder: newCoupon.minOrder ? parseFloat(newCoupon.minOrder) : undefined,
      maxUses: newCoupon.maxUses ? parseInt(newCoupon.maxUses) : undefined,
      isActive: true,
    });
    if (result.success) {
      setNewCoupon({ code: '', discount: '', type: 'percentage', minOrder: '', maxUses: '' });
      setCouponDialogOpen(false);
      toast({ title: 'تم إضافة الكوبون بنجاح' });
    }
  };

  const toggleCouponStatus = async (id: string) => {
    const coupon = coupons.find(c => c.id === id);
    if (coupon) {
      await updateCoupon(id, { isActive: !coupon.isActive });
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    const result = await deleteCouponApi(id);
    if (result.success) {
      toast({ title: 'تم حذف الكوبون' });
    }
  };

  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const url = await uploadImage(file, 'banners');
    if (url) {
      setNewBanner({ ...newBanner, imageUrl: url });
    }
  };

  const handleAddBannerSubmit = async () => {
    if (!newBanner.title || !newBanner.imageUrl) {
      toast({ title: 'خطأ', description: 'يرجى ملء الحقول المطلوبة', variant: 'destructive' });
      return;
    }
    
    let linkUrl = '';
    if (newBanner.linkType === 'product' && newBanner.linkProductId) {
      linkUrl = `product:${newBanner.linkProductId}`;
    } else if (newBanner.linkType === 'coupon' && newBanner.couponCode) {
      linkUrl = `coupon:${newBanner.couponCode}`;
    }
    
    if (editingBanner) {
      // Update existing banner
      const result = await updateBanner(editingBanner.id, {
        title: newBanner.title,
        subtitle: newBanner.subtitle || undefined,
        imageUrl: newBanner.imageUrl,
        linkUrl: linkUrl || undefined,
      });
      if (result.success) {
        resetBannerForm();
        toast({ title: 'تم تحديث الإعلان بنجاح' });
      }
    } else {
      // Add new banner
      const result = await addBanner({
        title: newBanner.title,
        subtitle: newBanner.subtitle || undefined,
        imageUrl: newBanner.imageUrl,
        linkUrl: linkUrl || undefined,
        isActive: true,
      });
      if (result.success) {
        resetBannerForm();
        toast({ title: 'تم إضافة الإعلان بنجاح' });
      }
    }
  };

  const resetBannerForm = () => {
    setNewBanner({ title: '', subtitle: '', imageUrl: '', linkType: 'none', linkProductId: '', couponCode: '' });
    setEditingBanner(null);
    setBannerDialogOpen(false);
  };

  const openEditBanner = (banner: typeof banners[0]) => {
    setEditingBanner(banner);
    let linkType: 'none' | 'product' | 'coupon' = 'none';
    let linkProductId = '';
    let couponCode = '';
    
    if (banner.linkUrl?.startsWith('product:')) {
      linkType = 'product';
      linkProductId = banner.linkUrl.replace('product:', '');
    } else if (banner.linkUrl?.startsWith('coupon:')) {
      linkType = 'coupon';
      couponCode = banner.linkUrl.replace('coupon:', '');
    }
    
    setNewBanner({
      title: banner.title,
      subtitle: banner.subtitle || '',
      imageUrl: banner.imageUrl,
      linkType,
      linkProductId,
      couponCode,
    });
    setBannerDialogOpen(true);
  };

  const toggleBannerStatus = async (id: string) => {
    const banner = banners.find(b => b.id === id);
    if (banner) {
      await updateBanner(id, { isActive: !banner.isActive });
    }
  };

  const handleDeleteBanner = async (id: string) => {
    const result = await deleteBannerApi(id);
    if (result.success) {
      toast({ title: 'تم حذف الإعلان' });
    }
  };

  const handleSendNotification = async () => {
    const { title, message, target, phone } = newNotification;
    if (!title.trim() || !message.trim()) {
      toast({ title: 'خطأ', description: 'يرجى ملء الحقول المطلوبة', variant: 'destructive' });
      return;
    }

    setSendingNotification(true);
    try {
      const recipient = await resolveNotificationRecipient(target, phone, async phones => {
        const { data, error } = await supabase.from('profiles').select('user_id').in('phone', phones).limit(2);
        if (error) throw new Error('تعذّر البحث عن المستخدم. حاول مرة أخرى.');
        return data;
      });
      const result = await sendNotification(title, message, 'system', recipient);
      if (!result.success) return;

      setNewNotification({ title: '', message: '', target: 'all', phone: '' });
      setNotificationDialogOpen(false);
      toast({ title: 'تم إرسال الإشعار بنجاح' });
      void showBrowserNotification('Cute Smile', 'تم إرسال الإشعار بنجاح');
    } catch (error) {
      const description = error instanceof Error ? error.message : 'تعذّر إرسال الإشعار';
      toast({ title: 'خطأ', description, variant: 'destructive' });
    } finally {
      setSendingNotification(false);
    }
  };

  const getBannerLinkInfo = (linkUrl?: string) => {
    if (!linkUrl) return null;
    if (linkUrl.startsWith('product:')) {
      const productId = linkUrl.replace('product:', '');
      const product = products.find(p => p.id === productId);
      return { type: 'product', label: product?.name || 'منتج' };
    }
    if (linkUrl.startsWith('coupon:')) {
      return { type: 'coupon', label: linkUrl.replace('coupon:', '') };
    }
    return { type: 'url', label: linkUrl };
  };

  return (
    <div>
      <div className="admin-heading flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary/10" style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}>
          <SettingsIcon size={24} className="text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">الإعدادات</h1>
          <p className="text-sm text-muted-foreground">إدارة التوصيل والكوبونات والإعلانات والإشعارات</p>
        </div>
      </div>

      <Tabs dir="rtl" defaultValue="delivery" className="space-y-6">
        <TabsList className="grid grid-cols-6 w-full" style={{ borderRadius: '20px' }}>
          <TabsTrigger value="delivery" className="gap-2" style={{ borderRadius: '15px' }}>
            <Truck size={16} />
            <span>التوصيل</span>
          </TabsTrigger>
          <TabsTrigger value="discounts" className="gap-2" style={{ borderRadius: '15px' }}>
            <Percent size={16} />
            <span>الخصومات</span>
          </TabsTrigger>
          <TabsTrigger value="coupons" className="gap-2" style={{ borderRadius: '15px' }}>
            <Tag size={16} />
            <span>الكوبونات</span>
          </TabsTrigger>
          <TabsTrigger value="banners" className="gap-2" style={{ borderRadius: '15px' }}>
            <Megaphone size={16} />
            <span>الإعلانات</span>
          </TabsTrigger>
          <TabsTrigger value="music" className="gap-2" style={{ borderRadius: '15px' }}>
            <Music size={16} />
            <span>الموسيقى</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2" style={{ borderRadius: '15px' }}>
            <Bell size={16} />
            <span>الإشعارات</span>
          </TabsTrigger>
        </TabsList>

        {/* Delivery Tab */}
        <TabsContent value="delivery">
          <div className="space-y-6">
            {/* Tiered Pricing */}
            <Card style={{ borderRadius: '25px' }}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck size={20} className="text-primary" />
                  شرائح التوصيل حسب قيمة الطلب
                </CardTitle>
                <CardDescription>كلما زادت قيمة الطلب، ينخفض سعر التوصيل تلقائياً</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {deliveryTiers.map((tier) => (
                  <div key={tier.id} className="flex items-center justify-between p-3 bg-secondary/30" style={{ borderRadius: '12px' }}>
                    <div>
                      <span className="font-medium">من {tier.minOrderValue.toLocaleString()} د.ع</span>
                      <span className="mx-2 text-muted-foreground">←</span>
                      <span className="font-bold text-primary">
                        {tier.deliveryPrice === 0 ? 'مجاني' : `${tier.deliveryPrice.toLocaleString()} د.ع`}
                      </span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" aria-label="حذف شريحة التوصيل" onClick={() => deleteDeliveryTier(tier.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Label>الحد الأدنى للطلب (د.ع)</Label>
                    <Input type="number" value={newTierMin} onChange={(e) => setNewTierMin(e.target.value)} placeholder="0" dir="ltr" className="mt-1" style={{ borderRadius: '12px' }} />
                  </div>
                  <div className="flex-1">
                    <Label>سعر التوصيل (د.ع)</Label>
                    <Input type="number" value={newTierPrice} onChange={(e) => setNewTierPrice(e.target.value)} placeholder="0 = مجاني" dir="ltr" className="mt-1" style={{ borderRadius: '12px' }} />
                  </div>
                  <Button aria-label="إضافة شريحة توصيل" onClick={handleAddTier} style={{ borderRadius: '12px' }}>
                    <Plus size={18} />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Province Exceptions */}
            <Card style={{ borderRadius: '25px' }}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package size={20} className="text-primary" />
                  استثناءات المحافظات
                </CardTitle>
                <CardDescription>تحديد سعر توصيل ثابت لمحافظة معينة (يتجاوز الشرائح)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {deliveryPrices.filter(d => d.isException).map((dp) => (
                  <div key={dp.id} className="flex items-center justify-between p-3 bg-warning/10" style={{ borderRadius: '12px' }}>
                    <div>
                      <span className="font-medium">{dp.province}</span>
                      <span className="mx-2 text-muted-foreground">←</span>
                      <span className="font-bold text-warning">{dp.price.toLocaleString()} د.ع (ثابت)</span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" aria-label="حذف الاستثناء" onClick={() => removeProvinceException(dp.province)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Label>المحافظة</Label>
                    <Select value={exceptionProvince} onValueChange={setExceptionProvince}>
                      <SelectTrigger className="mt-1" style={{ borderRadius: '12px' }}><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent style={{ borderRadius: '12px' }}>
                        {Object.keys(IRAQI_PROVINCES).map(p => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex-1">
                    <Label>سعر التوصيل (د.ع)</Label>
                    <Input type="number" value={exceptionPrice} onChange={(e) => setExceptionPrice(e.target.value)} placeholder="0" dir="ltr" className="mt-1" style={{ borderRadius: '12px' }} />
                  </div>
                  <Button aria-label="إضافة استثناء محافظة" onClick={handleAddException} style={{ borderRadius: '12px' }}>
                    <Plus size={18} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Discount Tiers Tab */}
        <TabsContent value="discounts">
          <Card style={{ borderRadius: '25px' }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Percent size={20} className="text-primary" />
                شرائح الخصم التلقائي
              </CardTitle>
              <CardDescription>خصومات تُطبَّق تلقائياً عند وصول قيمة السلة لمبلغ معين</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {dTiers.map((tier) => (
                <div key={tier.id} className="flex items-center justify-between p-3 bg-secondary/30" style={{ borderRadius: '12px' }}>
                  <div>
                    <span className="font-medium">من {tier.minOrderValue.toLocaleString()} د.ع</span>
                    <span className="mx-2 text-muted-foreground">←</span>
                    <span className="font-bold text-primary">
                      {tier.discountPercentage > 0 && `${tier.discountPercentage}%`}
                      {tier.discountPercentage > 0 && tier.discountFixed > 0 && ' + '}
                      {tier.discountFixed > 0 && `${tier.discountFixed.toLocaleString()} د.ع`}
                    </span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" aria-label="حذف شريحة الخصم" onClick={() => deleteDiscTier(tier.id)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))}
              <div className="flex gap-2 items-end flex-wrap">
                <div className="flex-1 min-w-[120px]">
                  <Label>الحد الأدنى (د.ع)</Label>
                  <Input type="number" value={newDiscMin} onChange={(e) => setNewDiscMin(e.target.value)} placeholder="50000" dir="ltr" className="mt-1" style={{ borderRadius: '12px' }} />
                </div>
                <div className="flex-1 min-w-[100px]">
                  <Label>خصم نسبة %</Label>
                  <Input type="number" value={newDiscPercent} onChange={(e) => setNewDiscPercent(e.target.value)} placeholder="5" dir="ltr" className="mt-1" style={{ borderRadius: '12px' }} />
                </div>
                <div className="flex-1 min-w-[100px]">
                  <Label>خصم ثابت (د.ع)</Label>
                  <Input type="number" value={newDiscFixed} onChange={(e) => setNewDiscFixed(e.target.value)} placeholder="0" dir="ltr" className="mt-1" style={{ borderRadius: '12px' }} />
                </div>
                <Button onClick={async () => {
                  if (!newDiscMin || (!newDiscPercent && !newDiscFixed)) {
                    toast({ title: 'خطأ', description: 'يرجى ملء الحقول المطلوبة', variant: 'destructive' });
                    return;
                  }
                  const result = await addDiscountTier(parseInt(newDiscMin), parseFloat(newDiscPercent || '0'), parseFloat(newDiscFixed || '0'));
                  if (result.success) {
                    toast({ title: 'تم إضافة شريحة الخصم' });
                    setNewDiscMin(''); setNewDiscPercent(''); setNewDiscFixed('');
                  }
                }} style={{ borderRadius: '12px' }}>
                  <Plus size={18} />
                </Button>
              </div>
              {dTiers.length === 0 && <div className="text-center py-4 text-muted-foreground text-sm">لا توجد شرائح خصم - أضف شريحة لتفعيل الخصم التلقائي</div>}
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
                <CardDescription>إدارة كوبونات الخصم للعملاء</CardDescription>
              </div>
              <Dialog open={couponDialogOpen} onOpenChange={setCouponDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2" style={{ borderRadius: '15px' }}>
                    <Plus size={18} />
                    إضافة كوبون
                  </Button>
                </DialogTrigger>
                <DialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }}>
                  <DialogHeader>
                    <DialogTitle>إضافة كوبون جديد</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label>كود الكوبون *</Label>
                      <Input value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} placeholder="WELCOME10" className="mt-1" style={{ borderRadius: '12px' }} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>نوع الخصم</Label>
                        <Select value={newCoupon.type} onValueChange={(v: 'percentage' | 'fixed') => setNewCoupon({ ...newCoupon, type: v })}>
                          <SelectTrigger className="mt-1" style={{ borderRadius: '12px' }}><SelectValue /></SelectTrigger>
                          <SelectContent style={{ borderRadius: '12px' }}>
                            <SelectItem value="percentage">نسبة مئوية %</SelectItem>
                            <SelectItem value="fixed">مبلغ ثابت</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>قيمة الخصم *</Label>
                        <Input type="number" value={newCoupon.discount} onChange={(e) => setNewCoupon({ ...newCoupon, discount: e.target.value })} placeholder={newCoupon.type === 'percentage' ? '10' : '5000'} className="mt-1" dir="ltr" style={{ borderRadius: '12px' }} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>الحد الأدنى للطلب</Label>
                        <Input type="number" value={newCoupon.minOrder} onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: e.target.value })} placeholder="اختياري" className="mt-1" dir="ltr" style={{ borderRadius: '12px' }} />
                      </div>
                      <div>
                        <Label>الحد الأقصى للاستخدام</Label>
                        <Input type="number" value={newCoupon.maxUses} onChange={(e) => setNewCoupon({ ...newCoupon, maxUses: e.target.value })} placeholder="غير محدود" className="mt-1" dir="ltr" style={{ borderRadius: '12px' }} />
                      </div>
                    </div>
                    <Button onClick={handleAddCouponSubmit} className="w-full" style={{ borderRadius: '15px' }}>إضافة الكوبون</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {coupons.map(coupon => (
                  <div key={coupon.id} className={`flex items-center justify-between p-4 border ${coupon.isActive ? 'bg-card' : 'bg-muted/50 opacity-60'}`} style={{ borderRadius: '15px' }}>
                    <div className="flex items-center gap-4">
                      <div className={`p-3 ${coupon.isActive ? 'bg-primary/10' : 'bg-muted'}`} style={{ borderRadius: '12px' }}>
                        <Percent size={20} className={coupon.isActive ? 'text-primary' : 'text-muted-foreground'} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold font-mono text-lg">{coupon.code}</span>
                          <Badge variant={coupon.isActive ? 'default' : 'secondary'}>{coupon.isActive ? 'فعال' : 'معطل'}</Badge>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                          <span>خصم {coupon.discount}{coupon.type === 'percentage' ? '%' : ' د.ع'}</span>
                          {coupon.minOrder && <span>• الحد الأدنى: {coupon.minOrder.toLocaleString()}</span>}
                          <span>• استخدم {coupon.usedCount} مرة</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={coupon.isActive} onCheckedChange={() => toggleCouponStatus(coupon.id)} />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 size={18} /></Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }}>
                          <AlertDialogHeader>
                            <AlertDialogTitle>حذف الكوبون</AlertDialogTitle>
                            <AlertDialogDescription>هل أنت متأكد من حذف كوبون "{coupon.code}"؟</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel style={{ borderRadius: '12px' }}>إلغاء</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteCoupon(coupon.id)} className="bg-destructive hover:bg-destructive/90" style={{ borderRadius: '12px' }}>حذف</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ))}
                {coupons.length === 0 && <div className="text-center py-8 text-muted-foreground">لا توجد كوبونات</div>}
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
                <CardDescription>إدارة البانرات الإعلانية</CardDescription>
              </div>
              <Dialog open={bannerDialogOpen} onOpenChange={(open) => {
                if (!open) resetBannerForm();
                setBannerDialogOpen(open);
              }}>
                <DialogTrigger asChild>
                  <Button className="gap-2" style={{ borderRadius: '15px' }} onClick={() => { setEditingBanner(null); setNewBanner({ title: '', subtitle: '', imageUrl: '', linkType: 'none', linkProductId: '', couponCode: '' }); }}>
                    <Plus size={18} />
                    إضافة إعلان
                  </Button>
                </DialogTrigger>
                <DialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }} className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>{editingBanner ? 'تعديل الإعلان' : 'إضافة إعلان جديد'}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label>عنوان الإعلان *</Label>
                      <Input value={newBanner.title} onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })} placeholder="عروض العيد" className="mt-1" style={{ borderRadius: '12px' }} />
                    </div>
                    <div>
                      <Label>العنوان الفرعي</Label>
                      <Input value={newBanner.subtitle} onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })} placeholder="خصم 30% على جميع الألعاب" className="mt-1" style={{ borderRadius: '12px' }} />
                    </div>
                    <div>
                      <Label>صورة الإعلان *</Label>
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerImageUpload} />
                      {newBanner.imageUrl ? (
                        <div className="mt-2 relative">
                          <img src={newBanner.imageUrl} alt="Banner preview" className="w-full h-32 object-cover rounded-lg" />
                          <Button type="button" variant="secondary" size="sm" className="absolute top-2 right-2" onClick={() => setNewBanner({ ...newBanner, imageUrl: '' })}>تغيير</Button>
                        </div>
                      ) : (
                        <Button type="button" variant="outline" className="w-full mt-1 h-20 border-dashed gap-2" onClick={() => fileInputRef.current?.click()} disabled={uploading} style={{ borderRadius: '12px' }}>
                          {uploading ? <><Loader2 size={18} className="animate-spin" />جاري الرفع...</> : <><Upload size={18} />رفع صورة</>}
                        </Button>
                      )}
                    </div>
                    <div>
                      <Label>عند الضغط على الإعلان</Label>
                      <Select value={newBanner.linkType} onValueChange={(v: 'none' | 'product' | 'coupon') => setNewBanner({ ...newBanner, linkType: v })}>
                        <SelectTrigger className="mt-1" style={{ borderRadius: '12px' }}><SelectValue /></SelectTrigger>
                        <SelectContent style={{ borderRadius: '12px' }}>
                          <SelectItem value="none">لا شيء</SelectItem>
                          <SelectItem value="product">فتح منتج</SelectItem>
                          <SelectItem value="coupon">نسخ كود خصم</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {newBanner.linkType === 'product' && (
                      <div>
                        <Label>اختر المنتج</Label>
                        <Select value={newBanner.linkProductId} onValueChange={(v) => setNewBanner({ ...newBanner, linkProductId: v })}>
                          <SelectTrigger className="mt-1" style={{ borderRadius: '12px' }}><SelectValue placeholder="اختر منتج" /></SelectTrigger>
                          <SelectContent style={{ borderRadius: '12px' }}>
                            {products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    {newBanner.linkType === 'coupon' && (
                      <div>
                        <Label>كود الخصم</Label>
                        <Input value={newBanner.couponCode} onChange={(e) => setNewBanner({ ...newBanner, couponCode: e.target.value.toUpperCase() })} placeholder="SUMMER20" className="mt-1" style={{ borderRadius: '12px' }} />
                      </div>
                    )}
                    <Button onClick={handleAddBannerSubmit} className="w-full" style={{ borderRadius: '15px' }} disabled={uploading}>{editingBanner ? 'تحديث الإعلان' : 'إضافة الإعلان'}</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                {banners.map(banner => {
                  const linkInfo = getBannerLinkInfo(banner.linkUrl);
                  return (
                    <Card key={banner.id} className={`overflow-hidden ${!banner.isActive && 'opacity-60'}`} style={{ borderRadius: '20px' }}>
                      <div className="relative aspect-video">
                        <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-3 right-3 left-3 text-white">
                          <h3 className="font-bold">{banner.title}</h3>
                          {banner.subtitle && <p className="text-sm opacity-80">{banner.subtitle}</p>}
                        </div>
                        <Badge className="absolute top-2 left-2" variant={banner.isActive ? 'default' : 'secondary'}>{banner.isActive ? 'فعال' : 'معطل'}</Badge>
                        {linkInfo && (
                          <Badge className="absolute top-2 right-2" variant="outline">
                            {linkInfo.type === 'product' && <><Package size={12} className="mr-1" />{linkInfo.label}</>}
                            {linkInfo.type === 'coupon' && <><Copy size={12} className="mr-1" />{linkInfo.label}</>}
                          </Badge>
                        )}
                      </div>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Switch checked={banner.isActive} onCheckedChange={() => toggleBannerStatus(banner.id)} />
                            <span className="text-sm text-muted-foreground">{banner.isActive ? 'فعال' : 'معطل'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openEditBanner(banner)}>
                              <Pencil size={16} />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 size={18} /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }}>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>حذف الإعلان</AlertDialogTitle>
                                  <AlertDialogDescription>هل أنت متأكد من حذف إعلان "{banner.title}"؟</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel style={{ borderRadius: '12px' }}>إلغاء</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDeleteBanner(banner.id)} className="bg-destructive hover:bg-destructive/90" style={{ borderRadius: '12px' }}>حذف</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
                {banners.length === 0 && <div className="col-span-2 text-center py-8 text-muted-foreground">لا توجد إعلانات</div>}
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
                <CardDescription>إرسال إشعارات للمستخدمين</CardDescription>
              </div>
              <Dialog open={notificationDialogOpen} onOpenChange={setNotificationDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2" style={{ borderRadius: '15px' }}>
                    <Send size={18} />
                    إرسال إشعار
                  </Button>
                </DialogTrigger>
                <DialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }}>
                  <DialogHeader>
                    <DialogTitle>إرسال إشعار جديد</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label>عنوان الإشعار *</Label>
                      <Input value={newNotification.title} onChange={(e) => setNewNotification({ ...newNotification, title: e.target.value })} placeholder="عرض خاص!" className="mt-1" style={{ borderRadius: '12px' }} />
                    </div>
                    <div>
                      <Label>نص الإشعار *</Label>
                      <Textarea value={newNotification.message} onChange={(e) => setNewNotification({ ...newNotification, message: e.target.value })} placeholder="خصم 20% على جميع الألعاب..." className="mt-1" rows={3} style={{ borderRadius: '12px' }} />
                    </div>
                    <div>
                      <Label>إرسال إلى</Label>
                      <div className="flex gap-3 mt-2">
                        <Button type="button" variant={newNotification.target === 'all' ? 'default' : 'outline'} className="flex-1 gap-2" onClick={() => setNewNotification({ ...newNotification, target: 'all', phone: '' })} style={{ borderRadius: '12px' }}>
                          <Users size={18} />
                          جميع المستخدمين
                        </Button>
                        <Button type="button" variant={newNotification.target === 'specific' ? 'default' : 'outline'} className="flex-1 gap-2" onClick={() => setNewNotification({ ...newNotification, target: 'specific' })} style={{ borderRadius: '12px' }}>
                          <User size={18} />
                          مستخدم معين
                        </Button>
                      </div>
                    </div>
                    {newNotification.target === 'specific' && (
                      <div>
                        <Label htmlFor="recipient-phone">رقم هاتف المستخدم</Label>
                        <Input id="recipient-phone" type="tel" value={newNotification.phone} onChange={(e) => setNewNotification({ ...newNotification, phone: e.target.value })} placeholder="07xxxxxxxxx" className="mt-1" dir="ltr" style={{ borderRadius: '12px' }} />
                      </div>
                    )}
                    <Button onClick={handleSendNotification} disabled={sendingNotification} className="w-full gap-2" style={{ borderRadius: '15px' }}>
                      {sendingNotification ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                      {sendingNotification ? 'جاري الإرسال...' : 'إرسال الإشعار'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {dbNotifications.map(notification => (
                  <div key={notification.id} className="flex items-start gap-4 p-4 bg-muted/30 border" style={{ borderRadius: '15px' }}>
                    <div className="p-2 bg-primary/10" style={{ borderRadius: '10px' }}>
                      {notification.userId === null ? <Users size={20} className="text-primary" /> : <User size={20} className="text-primary" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{notification.title}</span>
                        <Badge variant="outline" className="gap-1">تم الإرسال</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span>{notification.userId === null ? 'جميع المستخدمين' : `مستخدم محدد`}</span>
                        <span>•</span>
                        <span>{notification.createdAt.toLocaleString('ar-IQ')}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {dbNotifications.length === 0 && <div className="text-center py-8 text-muted-foreground">لم يتم إرسال أي إشعارات بعد</div>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Music Tab */}
        <TabsContent value="music">
          <Card style={{ borderRadius: '25px' }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Music size={20} className="text-primary" />
                إدارة الموسيقى
              </CardTitle>
              <CardDescription>رفع مقاطع موسيقية mp3 ليستمتع بها الزوار</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <Label>اسم المقطع</Label>
                  <Input
                    value={newMusicTitle}
                    onChange={(e) => setNewMusicTitle(e.target.value)}
                    placeholder="أدخل اسم المقطع"
                    className="mt-1"
                    style={{ borderRadius: '12px' }}
                  />
                </div>
                <input
                  ref={musicFileInputRef}
                  type="file"
                  accept="audio/mp3,audio/mpeg"
                  className="hidden"
                  onChange={handleMusicUpload}
                />
                <Button
                  onClick={() => musicFileInputRef.current?.click()}
                  disabled={musicUploading}
                  className="gap-2"
                  style={{ borderRadius: '12px' }}
                >
                  {musicUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                  رفع MP3
                </Button>
              </div>

              <div className="space-y-2">
                {tracks.map((track) => (
                  <div
                    key={track.id}
                    className="flex items-center justify-between p-3 bg-muted/50 border"
                    style={{ borderRadius: '12px' }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10" style={{ borderRadius: '50%' }}>
                        <Music size={18} className="text-primary" />
                      </div>
                      <span className="font-medium">{track.title}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      onClick={() => handleDeleteMusic(track.id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                ))}
                {tracks.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    لا توجد مقاطع موسيقية. قم برفع ملف MP3 لإضافته.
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
