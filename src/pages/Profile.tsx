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

import { useUserOrders } from '@/hooks/useOrders';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/LanguageContext';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, Order } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';

const Profile = () => {
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const { orders, loading: ordersLoading, cancelOrder } = useUserOrders();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm('هل أنت متأكد من إلغاء هذا الطلب؟')) return;
    try {
      setCancellingId(orderId);
      await cancelOrder(orderId);
      toast({ title: 'تم إلغاء الطلب بنجاح' });
      setSelectedOrder(null);
    } catch (e: any) {
      toast({ title: 'تعذر إلغاء الطلب', description: e.message, variant: 'destructive' });
    } finally {
      setCancellingId(null);
    }
  };

  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  const dateLocale = language === 'ar' ? ar : language === 'ku' ? ar : enUS;
  
  // Get active tab from URL or default to 'profile'
  const activeTab = searchParams.get('tab') || 'profile';
  
  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };
  
  const [profileData, setProfileData] = useState({
    name: 'مستخدم Cute Smile',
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
    toast({ title: t('dataSaved') });
  };

  const handleChangePassword = () => {
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      toast({ 
        title: t('error'), 
        description: t('fillAllFields'),
        variant: 'destructive' 
      });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      toast({ 
        title: t('error'), 
        description: t('passwordMismatch'),
        variant: 'destructive' 
      });
      return;
    }
    if (passwords.new.length < 6) {
      toast({ 
        title: t('error'), 
        description: t('passwordTooShort'),
        variant: 'destructive' 
      });
      return;
    }
    
    setPasswords({ current: '', new: '', confirm: '' });
    toast({ title: t('passwordChanged') });
  };

  const handleAvatarChange = () => {
    toast({ title: t('changeAvatar') });
  };

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 container mx-auto px-4 py-8">
        {/* Back button */}
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowRight size={20} />
          <span>{t('backToHome')}</span>
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <Cloud size={36} className="text-primary fill-primary/30" />
          <h1 className="text-3xl font-bold text-foreground">{t('profilePage')}</h1>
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
              <span className="hidden sm:inline">{t('myProfile')}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="orders" 
              className="gap-2 data-[state=active]:bg-card"
              style={{ borderRadius: '20px' }}
            >
              <Package size={16} />
              <span className="hidden sm:inline">{t('myOrders')}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="addresses" 
              className="gap-2 data-[state=active]:bg-card"
              style={{ borderRadius: '20px' }}
            >
              <MapPin size={16} />
              <span className="hidden sm:inline">{t('addresses')}</span>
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
                    {t('personalInfo')}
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
                    <Label htmlFor="name">{t('fullName')}</Label>
                    <Input
                      id="name"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      className="mt-1"
                      style={{ borderRadius: '15px' }}
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">{t('phone')}</Label>
                    <Input
                      id="phone"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="mt-1"
                      dir="ltr"
                      style={{ borderRadius: '15px' }}
                      placeholder="07xxxxxxxxx"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {t('usedForLogin')}
                    </p>
                  </div>

                  <Button 
                    onClick={handleSaveProfile} 
                    className="w-full"
                    style={{ borderRadius: '20px' }}
                  >
                    {t('saveChanges')}
                  </Button>
                </CardContent>
              </Card>

              {/* Change Password */}
              <Card style={{ borderRadius: '25px' }}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock size={20} className="text-primary" />
                    {t('changePassword')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="current-password">{t('currentPassword')}</Label>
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
                    <Label htmlFor="new-password">{t('newPassword')}</Label>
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
                    <Label htmlFor="confirm-password">{t('confirmPassword')}</Label>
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
                    {t('changePassword')}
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
                  {t('myOrders')} ({userOrders.length})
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
                    <p className="text-muted-foreground mb-4">{t('noOrdersYet')}</p>
                    <Link to="/">
                      <Button style={{ borderRadius: '20px' }}>{t('browseProducts')}</Button>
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
                                <span>{order.items.length} {t('products')}</span>
                                <span>{order.totalPrice.toLocaleString()} {t('currency')}</span>
                                <span>
                                  {formatDistanceToNow(order.createdAt, { addSuffix: true, locale: dateLocale })}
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
                              {t('orderDetails')}
                              <ChevronLeft size={16} />
                            </Button>
                          </div>

                          {order.status === 'pending' && (
                            <Button
                              variant="destructive"
                              size="sm"
                              className="mt-3 w-full"
                              style={{ borderRadius: '15px' }}
                              disabled={cancellingId === order.id}
                              onClick={() => handleCancelOrder(order.id)}
                            >
                              {cancellingId === order.id ? <Loader2 className="animate-spin" size={16} /> : 'إلغاء الطلب'}
                            </Button>
                          )}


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
                {t('orderDetails')} #{selectedOrder?.id}
              </DialogTitle>
            </DialogHeader>
            
            {selectedOrder && (
              <div className="space-y-4">
                {/* Status */}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('orderStatus')}</span>
                  <span 
                    className={`text-sm px-3 py-1 ${ORDER_STATUS_COLORS[selectedOrder.status]}`}
                    style={{ borderRadius: '20px' }}
                  >
                    {ORDER_STATUS_LABELS[selectedOrder.status]}
                  </span>
                </div>
                
                {/* Order Info */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('orderDate')}</span>
                    <span>{selectedOrder.createdAt.toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('address')}</span>
                    <span className="text-end max-w-[60%]">{selectedOrder.customerAddress}</span>
                  </div>
                </div>

                {/* Items */}
                <div className="border-t pt-4">
                  <h4 className="font-bold mb-3">{t('products')} ({selectedOrder.items.length})</h4>
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {selectedOrder.items.map((item, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <img 
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-12 h-12 object-cover"
                          style={{ borderRadius: '10px' }}
                        />
                        <div className="flex-1">
                          <p className="font-medium text-sm">{item.product.name}</p>
                          {item.selectedVariant && (
                            <p className="text-xs text-muted-foreground">{item.selectedVariant.name}</p>
                          )}
                        </div>
                        <div className="text-end">
                          <p className="text-sm font-bold">{item.product.price.toLocaleString()} {t('currency')}</p>
                          <p className="text-xs text-muted-foreground">×{item.quantity}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total */}
                <div className="border-t pt-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">{t('subtotal')}</span>
                    <span>{(selectedOrder.totalPrice - selectedOrder.deliveryPrice).toLocaleString()} {t('currency')}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">{t('deliveryFee')}</span>
                    <span>{selectedOrder.deliveryPrice.toLocaleString()} {t('currency')}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg">
                    <span>{t('total')}</span>
                    <span className="text-primary">{selectedOrder.totalPrice.toLocaleString()} {t('currency')}</span>
                  </div>
                </div>

                {selectedOrder.status === 'pending' && (
                  <Button
                    variant="destructive"
                    className="w-full"
                    style={{ borderRadius: '15px' }}
                    disabled={cancellingId === selectedOrder.id}
                    onClick={() => handleCancelOrder(selectedOrder.id)}
                  >
                    {cancellingId === selectedOrder.id ? <Loader2 className="animate-spin" size={16} /> : 'إلغاء الطلب'}
                  </Button>
                )}

              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
      
      
    </div>
  );
};

export default Profile;