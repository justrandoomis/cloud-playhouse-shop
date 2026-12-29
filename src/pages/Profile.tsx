import { FormEvent, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAccountProfile } from '@/hooks/useAccountProfile';
import { supabase } from '@/integrations/supabase/client';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  User, 
  MapPin, 
  Package, 
  ShieldCheck,
  Phone,
  UserRoundPen,
  ArrowRight, 
  Search,
  X,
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
import { Order } from '@/types';
import { imageFallback } from '@/lib/imageOptimization';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
const orderColors: Record<Order['status'], string> = {
  pending: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
  processing: 'bg-primary/10 text-primary',
  shipped: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-200',
  delivered: 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
  cancelled: 'bg-rose-500/10 text-rose-800 dark:text-rose-300',
  returned: 'bg-secondary text-muted-foreground',
};
const countItems = (order: Order) => order.items.reduce((sum, item) => sum + item.quantity, 0);

const Profile = () => {
  const { toast } = useToast();
  const { t, language, dir } = useLanguage();
  const { user } = useAuth();
  const { profile, saveName } = useAccountProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const { orders, loading: ordersLoading, error: ordersError, refetch, cancelOrder } = useUserOrders(searchParams.get('tab') === 'orders');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderGroup, setOrderGroup] = useState('orderAll');
  const [orderLimit, setOrderLimit] = useState(10);
  const query = orderSearch.trim().replace(/^#/, '').toLowerCase();
  const matchingOrders = orders.filter(order => {
    const open = ['pending', 'processing', 'shipped'].includes(order.status);
    if ((orderGroup === 'openOrders' && !open) || (orderGroup === 'closedOrders' && open)) return false;
    return !query || order.id.toLowerCase().includes(query) ||
      order.items.some(item => item.product.name.toLowerCase().includes(query));
  });
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancelOrder = async (orderId: string) => {
    if (cancellingId || !window.confirm(t('confirmCancelOrder'))) return;
    try {
      setCancellingId(orderId);
      await cancelOrder(orderId);
      toast({ title: t('orderCancelled') });
      setSelectedOrder(null);
    } catch {
      toast({ title: t('orderCancelError'), variant: 'destructive' });
    } finally {
      setCancellingId(null);
    }
  };

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  const dateFormat = new Intl.DateTimeFormat(language === 'ku' ? 'ckb-IQ' : language, { dateStyle: 'medium' });
  const formatDate = (date: Date) => Number.isFinite(date.getTime()) ? dateFormat.format(date) : '—';
  
  // Get active tab from URL or default to 'profile'
  const tab = searchParams.get('tab');
  const activeTab = tab === 'orders' || tab === 'addresses' ? tab : 'profile';
  
  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };
  
  const [draft, setDraft] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);
  const name = draft ?? profile.data?.full_name ?? '';
  const loginPhone = user?.email?.endsWith('@phone.local')
    ? '0' + user.email.split('@')[0]
    : user?.phone || profile.data?.phone || '';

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

  const handleSaveProfile = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || saveName.isPending || !profile.isSuccess) return;
    saveName.mutate(name, { onSuccess: () => setDraft(null) });
  };

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || changingPassword) return;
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
    
    setChangingPassword(true);
    try {
      // Reauthenticate the existing identity before submitting a replacement password.
      const credentials = user.email
        ? { email: user.email, password: passwords.current }
        : { phone: user.phone, password: passwords.current };
      const { data, error } = await supabase.auth.signInWithPassword(credentials);
      if (error?.code === 'invalid_credentials') {
        toast({ title: t('wrongPassword'), variant: 'destructive' });
        return;
      }
      if (error || data.user?.id !== user.id) throw new Error('Reauthentication failed');
      const result = await supabase.auth.updateUser({ password: passwords.new });
      if (result.error) {
        toast({
          title: t(result.error.code === 'same_password' ? 'samePassword' : 'accountRequestFailed'),
          variant: 'destructive',
        });
        return;
      }
      setPasswords({ current: '', new: '', confirm: '' });
      setShowPasswords({ current: false, new: false, confirm: false });
      toast({ title: t('passwordChanged') });
    } catch {
      toast({ title: t('accountRequestFailed'), variant: 'destructive' });
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 mx-auto max-w-[1280px] px-4 pt-5 pb-28 sm:pt-8 lg:px-8">
        {/* Back button */}
        <Link to="/" className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary mb-3 sm:mb-4 transition-colors">
          <ArrowRight size={20} className="ltr:rotate-180" />
          <span>{t('backToHome')}</span>
        </Link>

        <Tabs dir={dir} value={activeTab} onValueChange={handleTabChange} className="space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:mb-7">
            <div className="flex items-center gap-4 min-w-0">
              <Avatar className="size-14 sm:size-16 shrink-0 ring-1 ring-primary/40 ring-offset-4 ring-offset-background ms-1">
                <AvatarImage alt="" src={profile.data?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground font-extrabold text-2xl sm:text-3xl">
                  {profile.data?.full_name?.trim().charAt(0) || <User size={28} />}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h1 className="text-2xl font-extrabold sm:text-3xl">{t('profilePage')}</h1>
                <p className="font-medium text-muted-foreground truncate">{profile.data?.full_name}</p>
              </div>
            </div>
            <TabsList className="grid h-auto w-full lg:max-w-lg grid-cols-3 rounded-none border-b bg-transparent p-0">
              {([['profile', 'myProfile', User], ['orders', 'myOrders', Package], ['addresses', 'addresses', MapPin]] as const).map(([key, label, Icon]) => (
                <TabsTrigger key={key} value={key}
                  className="min-w-0 gap-1 sm:gap-2 min-h-12 flex-col sm:flex-row rounded-none px-0 py-2.5 border-b-[3px] border-transparent text-sm sm:text-base font-bold text-muted-foreground hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none">
                  <Icon size={18} />
                  <span className="max-w-full truncate">{t(label)}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4 md:gap-6">
              {/* Profile Info */}
              <Card className="flex flex-col rounded-3xl border-border/90 shadow-sm">
                <CardHeader className="p-5 pb-4 sm:p-6 sm:pb-5">
                  <CardTitle className="flex items-center gap-2.5 text-xl font-extrabold">
                    <UserRoundPen size={22} className="text-primary" />
                    {t('personalInfo')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col px-5 pb-5 sm:px-6 sm:pb-6">
                  {profile.isError || profile.isPaused ? (
                    <div className="space-y-3">
                      <p role="alert">{t('accountLoadError')}</p>
                      <Button variant="outline" onClick={() => profile.refetch()}>{t('retryAccount')}</Button>
                    </div>
                  ) : profile.isPending ? (
                    <p role="status">{t('loading')}</p>
                  ) : (
                    <form className="flex flex-1 flex-col gap-5" onSubmit={handleSaveProfile}>
                      <div>
                        <Label htmlFor="name">{t('fullName')}</Label>
                        <Input
                          id="name"
                          value={name}
                          autoComplete="name"
                          onChange={e => setDraft(e.target.value)}
                          maxLength={50}
                          required
                          disabled={saveName.isPending}
                          className="mt-1.5 h-12 rounded-xl text-base"
                        />
                      </div>
                      {loginPhone && (
                        <div>
                          <Label htmlFor="phone" className="flex items-center gap-1.5"><Phone size={14} className="text-muted-foreground" />{t('phone')}</Label>
                          <Input
                            id="phone"
                            value={loginPhone}
                            readOnly
                            type="tel"
                            className="mt-1.5 h-12 rounded-xl bg-muted/30 text-base tabular-nums"
                            dir="ltr"
                            aria-describedby="login-phone-hint"
                          />
                          <p id="login-phone-hint" className="text-sm text-muted-foreground mt-2">
                            {t('usedForLogin')}
                          </p>
                        </div>
                      )}
                      <Button
                        type="submit"
                        disabled={saveName.isPending || !name.trim() || name.trim() === profile.data?.full_name}
                        className="mt-auto w-full h-12 text-base rounded-xl font-bold disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100"
                      >
                        {t(saveName.isPending ? 'saving' : 'saveChanges')}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>

              {/* Change Password */}
              <Card className="flex flex-col rounded-3xl border-border/90 shadow-sm">
                <CardHeader className="p-5 pb-4 sm:p-6 sm:pb-5">
                  <CardTitle className="flex items-center gap-2.5 text-xl font-extrabold">
                    <ShieldCheck size={22} className="text-primary" />
                    {t('changePassword')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-5 sm:px-6 sm:pb-6">
                  <form className="space-y-4" onSubmit={handleChangePassword}>
                    {(['current', 'new', 'confirm'] as const).map(key => (
                      <div key={key}>
                        <Label htmlFor={`${key}-password`}>{t(`${key}Password`)}</Label>
                        <div className="relative mt-1">
                          <Input
                            id={`${key}-password`}
                            type={showPasswords[key] ? 'text' : 'password'}
                            value={passwords[key]}
                            autoComplete={key === 'current' ? 'current-password' : 'new-password'}
                            onChange={e => setPasswords({ ...passwords, [key]: e.target.value })}
                            dir="ltr"
                            disabled={changingPassword}
                            required
                            className="pr-12 h-12 rounded-xl text-base"
                          />
                          <button
                            type="button"
                            aria-label={`${t('showPassword')} (${t(`${key}Password`)})`}
                            aria-pressed={showPasswords[key]}
                            onClick={() => setShowPasswords({ ...showPasswords, [key]: !showPasswords[key] })}
                            className="absolute right-0 inset-y-0 grid w-12 place-items-center text-muted-foreground hover:text-foreground"
                          >
                            {showPasswords[key] ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>
                    ))}
                    <Button type="submit" disabled={changingPassword} variant="outline" className="w-full h-12 text-base rounded-xl font-bold">
                      {t(changingPassword ? 'saving' : 'changePassword')}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders">
            <Card className="rounded-3xl">
              <CardHeader className="p-5 sm:p-6">
                <CardTitle className="flex items-center gap-2.5 text-xl font-extrabold">
                  <Package size={20} className="text-primary" />
                  {t('myOrders')} ({orders.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
                {ordersLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="animate-spin text-primary" size={40} />
                  </div>
                ) : ordersError ? (
                  <div className="space-y-3">
                    <p role="alert">{t('accountLoadError')}</p>
                    <Button variant="outline" onClick={refetch}>{t('retryAccount')}</Button>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="text-center py-12">
                    <Package size={48} className="text-muted-foreground mx-auto mb-4 opacity-50" />
                    <p className="text-muted-foreground mb-4">{t('noOrdersYet')}</p>
                    <Button asChild className="rounded-full">
                      <Link to="/">{t('browseProducts')}</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-center">
                      <div className="relative">
                        <Search size={18} className="absolute start-3 top-3.5 text-muted-foreground" />
                        <Input type="text" inputMode="search" className="h-12 ps-10 pe-10 text-base rounded-xl"
                          value={orderSearch}
                          aria-label={t('searchOrderHistory')} placeholder={t('searchOrderHistory')}
                          onChange={event => { setOrderSearch(event.target.value); setOrderLimit(10); }} />
                        {orderSearch && (
                          <button type="button" onClick={() => setOrderSearch('')} aria-label={t('close')}
                            className="absolute end-1 top-1 grid size-10 place-items-center"><X size={17} /></button>
                        )}
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        {['orderAll', 'openOrders', 'closedOrders'].map(key => (
                          <Button key={key} size="sm" variant={orderGroup === key ? 'default' : 'outline'}
                            aria-pressed={orderGroup === key} className="flex-1 rounded-xl px-2 sm:px-4 min-h-10"
                            onClick={() => { setOrderGroup(key); setOrderLimit(10); }}>
                            {t(key)}
                          </Button>
                        ))}
                      </div>
                    </div>
                    {matchingOrders.length === 0 && (
                      <p role="status" className="text-center text-muted-foreground py-10">{t('noMatchingOrders')}</p>
                    )}
                    {matchingOrders.slice(0, orderLimit).map(order => (
                      <article key={order.id} className="border-t pt-5 sm:pt-6 space-y-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <bdi dir="ltr" className="font-extrabold break-all">#{order.id}</bdi>
                          <span className={`rounded-full px-3 py-1 text-sm font-bold ${orderColors[order.status]}`}>
                            {t(order.status)}
                          </span>
                          <time className="sm:ms-auto text-sm text-muted-foreground" dateTime={Number.isFinite(order.createdAt.getTime()) ? order.createdAt.toISOString() : undefined}>
                            {formatDate(order.createdAt)}
                          </time>
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                          <div className="flex gap-2 flex-wrap shrink-0">
                            {order.items.slice(0, 3).map((item, i) => (
                              <img key={i} loading="lazy" alt={item.product.name}
                                src={item.selectedVariant?.image || item.product.image || '/logo.png'}
                                onError={event => imageFallback(event.currentTarget)}
                                className="size-12 sm:size-14 rounded-xl object-cover bg-secondary" />
                            ))}
                            {order.items.length > 3 && <span className="size-12 sm:size-14 grid place-items-center rounded-xl bg-secondary">+{order.items.length - 3}</span>}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold">{order.items.map(item => item.product.name).join(' · ')}</p>
                            {order.customerAddress && <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
                              <MapPin className="shrink-0" size={15} />
                              <span className="truncate">{order.customerAddress}</span>
                            </p>}
                          </div>
                          <div className="flex sm:block items-center justify-between sm:text-end">
                            <span className="text-muted-foreground text-sm">{countItems(order)} {t('products')}</span>
                            <p className="text-lg font-extrabold text-primary">{order.totalPrice.toLocaleString()} {t('currency')}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-end flex-wrap gap-2 pt-1">
                          {order.status === 'pending' && (
                            <Button variant="ghost" size="sm" className="me-auto px-1.5 text-rose-700 dark:text-rose-300"
                              disabled={!!cancellingId} onClick={() => handleCancelOrder(order.id)}>
                              {cancellingId === order.id ? <Loader2 className="animate-spin" size={16} /> : t('cancelOrder')}
                            </Button>
                          )}
                          <Button size="sm" variant="outline" className="gap-1.5 rounded-xl text-primary min-h-10 font-bold"
                            onClick={() => setSelectedOrder(order)}>
                            {t('orderDetails')}<ChevronLeft size={16} className="ltr:rotate-180" />
                          </Button>
                        </div>
                      </article>
                    ))}
                    {matchingOrders.length > orderLimit && (
                      <Button className="w-full rounded-xl" variant="outline" onClick={() => setOrderLimit(limit => limit + 10)}>
                        {t('showMore')}
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Addresses Tab */}
          <TabsContent value="addresses">
            <Card style={{ borderRadius: '25px' }}>
              <CardContent className="p-4 sm:p-6">
                <AddressManager />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Order Details Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent 
            className="w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto p-5 sm:p-6"
            style={{ borderRadius: '25px' }}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 break-all text-base px-5">
                <Package size={20} className="text-primary" />
                {t('orderDetails')} #{selectedOrder?.id}
              </DialogTitle>
              <DialogDescription className="sr-only">{t('orderDetails')}</DialogDescription>
            </DialogHeader>
            
            {selectedOrder && (
              <div className="space-y-4">
                {/* Status */}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('orderStatus')}</span>
                  <span 
                    className={`text-sm px-3 py-1 ${orderColors[selectedOrder.status]}`}
                    style={{ borderRadius: '20px' }}
                  >
                    {t(selectedOrder.status)}
                  </span>
                </div>
                
                {/* Order Info */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('orderDate')}</span>
                    <span>{formatDate(selectedOrder.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('address')}</span>
                    <span className="text-end max-w-[60%] break-words">{selectedOrder.customerAddress}</span>
                  </div>
                </div>

                {/* Items */}
                <div className="border-t pt-4">
                  <h4 className="font-bold mb-3">{t('products')} ({countItems(selectedOrder)})</h4>
                  <div className="space-y-3">
                    {selectedOrder.items.map((item, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <img 
                          src={item.selectedVariant?.image || item.product.image || '/logo.png'}
                          loading="lazy"
                          onError={event => imageFallback(event.currentTarget)}
                          alt=""
                          className="w-14 h-14 shrink-0 object-cover"
                          style={{ borderRadius: '10px' }}
                        />
                        <div className="flex-1 min-w-0 break-words">
                          <p className="font-bold">{item.product.name}</p>
                          {item.selectedVariant && (
                            <p className="text-xs text-muted-foreground">{item.selectedVariant.name}</p>
                          )}
                        </div>
                        <div className="text-end">
                          <p className="text-sm font-bold">{(item.selectedVariant?.price ?? item.product.price).toLocaleString()} {t('currency')}</p>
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
                    className="w-full bg-transparent hover:bg-rose-500/10 text-rose-700 dark:text-rose-300"
                    disabled={cancellingId === selectedOrder.id}
                    onClick={() => handleCancelOrder(selectedOrder.id)}
                  >
                    {cancellingId === selectedOrder.id ? <Loader2 className="animate-spin" size={16} /> : t('cancelOrder')}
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
