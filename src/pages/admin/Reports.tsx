import { useState, useMemo } from 'react';
import { BarChart3, TrendingUp, TrendingDown, DollarSign, Package, XCircle, RotateCcw, Calendar, Cloud, Truck, Filter, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

// Planet-styled icon container with ring, glow, crater, and shading
type PlanetIconProps = {
  children: React.ReactNode;
  hue: number; // base hue for the planet
  size?: number; // outer size in px
  withRing?: boolean;
};
const PlanetIcon = ({ children, hue, size = 56, withRing = true }: PlanetIconProps) => {
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      {/* Orbiting ring */}
      {withRing && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            borderRadius: '50%',
            transform: 'rotate(-22deg)',
            border: `2px solid hsl(${hue} 70% 60% / 0.35)`,
            boxShadow: `0 0 0 1px hsl(${hue} 80% 75% / 0.15) inset`,
            scale: '1.18 0.45',
          }}
        />
      )}
      {/* Outer glow */}
      <div
        className="absolute inset-0"
        style={{
          borderRadius: '50%',
          boxShadow: `0 0 18px 2px hsl(${hue} 80% 60% / 0.35), 0 0 40px 6px hsl(${hue} 80% 55% / 0.15)`,
        }}
      />
      {/* Planet body */}
      <div
        className="absolute inset-0 flex items-center justify-center overflow-hidden"
        style={{
          borderRadius: '50%',
          background: `radial-gradient(circle at 30% 28%, hsl(${hue} 85% 72%) 0%, hsl(${hue} 70% 50%) 45%, hsl(${hue} 75% 28%) 100%)`,
          boxShadow: `inset -6px -8px 14px hsl(${hue} 70% 18% / 0.55), inset 4px 5px 10px hsl(${hue} 90% 90% / 0.35)`,
        }}
      >
        {/* Surface highlight */}
        <div
          className="absolute"
          style={{
            top: '14%', left: '20%',
            width: '32%', height: '22%',
            borderRadius: '50%',
            background: 'radial-gradient(ellipse, hsl(0 0% 100% / 0.55) 0%, transparent 70%)',
            filter: 'blur(2px)',
          }}
        />
        {/* Craters */}
        <div className="absolute" style={{ top: '55%', left: '22%', width: 8, height: 8, borderRadius: '50%', background: `hsl(${hue} 60% 22% / 0.55)`, boxShadow: `inset 1px 1px 1px hsl(${hue} 30% 10% / 0.6)` }} />
        <div className="absolute" style={{ top: '30%', right: '18%', width: 5, height: 5, borderRadius: '50%', background: `hsl(${hue} 60% 22% / 0.5)` }} />
        <div className="absolute" style={{ bottom: '18%', right: '28%', width: 6, height: 6, borderRadius: '50%', background: `hsl(${hue} 60% 22% / 0.45)` }} />
        {/* Icon on top */}
        <div className="relative z-10 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
          {children}
        </div>
      </div>
    </div>
  );
};
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useAdminOrders } from '@/hooks/useOrders';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { format, startOfDay, startOfMonth, startOfYear, isAfter, isBefore, addDays, addMonths, addYears, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';

type PeriodType = 'daily' | 'monthly' | 'yearly' | 'custom';

const Reports = () => {
  const { orders, loading } = useAdminOrders();
  const { deliveryPrices } = useDeliveryPrices();
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('monthly');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  // Build base delivery price per province (exception price takes precedence as the canonical base)
  const baseDeliveryByProvince = useMemo(() => {
    const map = new Map<string, number>();
    for (const dp of deliveryPrices) {
      if (dp.isException) {
        map.set(dp.province, dp.price);
      } else if (!map.has(dp.province)) {
        map.set(dp.province, dp.price);
      }
    }
    return map;
  }, [deliveryPrices]);

  const calcDeliveryLoss = (ordersList: typeof orders) => {
    let loss = 0;
    for (const o of ordersList) {
      const base = baseDeliveryByProvince.get(o.province);
      if (base === undefined) continue;
      const diff = base - (o.deliveryPrice || 0);
      if (diff > 0) loss += diff;
    }
    return loss;
  };

  const stats = useMemo(() => {
    const now = new Date();
    let startDate: Date;
    let endDate: Date = now;
    let periodLabel: string;
    let dateRange: string;

    if (selectedPeriod === 'custom' && customStartDate && customEndDate) {
      startDate = parseISO(customStartDate);
      endDate = parseISO(customEndDate);
      periodLabel = 'فترة مخصصة';
      dateRange = `${format(startDate, 'dd MMMM', { locale: ar })} - ${format(endDate, 'dd MMMM yyyy', { locale: ar })}`;
    } else {
      switch (selectedPeriod) {
        case 'daily':
          startDate = startOfDay(now);
          periodLabel = format(now, 'EEEE', { locale: ar });
          dateRange = format(now, 'dd MMMM yyyy', { locale: ar });
          break;
        case 'monthly':
          startDate = startOfMonth(now);
          periodLabel = format(now, 'MMMM', { locale: ar });
          dateRange = `${format(startDate, 'dd', { locale: ar })} - ${format(now, 'dd MMMM yyyy', { locale: ar })}`;
          break;
        case 'yearly':
        default:
          startDate = startOfYear(now);
          periodLabel = format(now, 'yyyy', { locale: ar });
          dateRange = `${format(startDate, 'dd MMMM', { locale: ar })} - ${format(now, 'dd MMMM yyyy', { locale: ar })}`;
          break;
      }
    }

    const periodOrders = orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      return (isAfter(orderDate, startDate) || format(orderDate, 'yyyy-MM-dd') === format(startDate, 'yyyy-MM-dd')) &&
             (isBefore(orderDate, endDate) || format(orderDate, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd'));
    });

    const deliveredOrders = periodOrders.filter(o => o.status === 'delivered');
    const cancelledOrders = periodOrders.filter(o => o.status === 'cancelled');
    const returnedOrders = periodOrders.filter(o => o.status === 'returned');

    const revenue = deliveredOrders.reduce((sum, o) => sum + o.totalPrice - o.deliveryPrice, 0);
    const cost = deliveredOrders.reduce((sum, o) => sum + o.totalCost, 0);
    const deliveryCost = deliveredOrders.reduce((sum, o) => sum + o.deliveryPrice, 0);
    const deliveryDiscountLoss = calcDeliveryLoss(deliveredOrders);
    const netProfit = revenue - cost - deliveryDiscountLoss;

    const cancelledRevenue = cancelledOrders.reduce((sum, o) => sum + o.totalPrice, 0);
    const returnedRevenue = returnedOrders.reduce((sum, o) => sum + o.totalPrice, 0);

    // Per-order detailed breakdown for delivered orders
    const orderBreakdown = deliveredOrders
      .map(o => {
        const base = baseDeliveryByProvince.get(o.province);
        const deliveryLoss = base !== undefined ? Math.max(0, base - (o.deliveryPrice || 0)) : 0;
        const itemsRevenue = o.totalPrice - o.deliveryPrice;
        const profit = itemsRevenue - o.totalCost - deliveryLoss;
        return {
          id: o.id,
          createdAt: o.createdAt,
          customerName: o.customerName,
          province: o.province,
          totalPrice: o.totalPrice,
          deliveryPrice: o.deliveryPrice,
          deliveryLoss,
          totalCost: o.totalCost,
          profit,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      periodLabel,
      dateRange,
      totalOrders: periodOrders.length,
      deliveredCount: deliveredOrders.length,
      cancelledCount: cancelledOrders.length,
      returnedCount: returnedOrders.length,
      revenue,
      cost,
      deliveryCost,
      deliveryDiscountLoss,
      netProfit,
      cancelledRevenue,
      returnedRevenue,
      profitMargin: revenue > 0 ? ((netProfit / revenue) * 100).toFixed(1) : 0,
      orderBreakdown,
    };
  }, [orders, selectedPeriod, customStartDate, customEndDate, baseDeliveryByProvince]);

  const getHistoricalData = useMemo(() => {
    const data: { label: string; date: string; revenue: number; profit: number; orders: number }[] = [];
    const now = new Date();

    // Don't show historical chart for custom period
    if (selectedPeriod === 'custom') return [];

    const periods = selectedPeriod === 'daily' ? 7 : selectedPeriod === 'monthly' ? 6 : 3;

    for (let i = periods - 1; i >= 0; i--) {
      let startDate: Date;
      let endDate: Date;
      let label: string;
      let date: string;

      switch (selectedPeriod) {
        case 'daily':
          startDate = startOfDay(addDays(now, -i));
          endDate = addDays(startDate, 1);
          label = format(startDate, 'EEE', { locale: ar });
          date = format(startDate, 'dd/MM', { locale: ar });
          break;
        case 'monthly':
          startDate = startOfMonth(addMonths(now, -i));
          endDate = addMonths(startDate, 1);
          label = format(startDate, 'MMM', { locale: ar });
          date = format(startDate, 'yyyy', { locale: ar });
          break;
        case 'yearly':
        default:
          startDate = startOfYear(addYears(now, -i));
          endDate = addYears(startDate, 1);
          label = format(startDate, 'yyyy');
          date = '';
          break;
      }

      const periodOrders = orders.filter(order => {
        const orderDate = new Date(order.createdAt);
        return (isAfter(orderDate, startDate) || format(orderDate, 'yyyy-MM-dd') === format(startDate, 'yyyy-MM-dd')) && 
               isBefore(orderDate, endDate);
      });

      const deliveredOrders = periodOrders.filter(o => o.status === 'delivered');
      const revenue = deliveredOrders.reduce((sum, o) => sum + o.totalPrice - o.deliveryPrice, 0);
      const cost = deliveredOrders.reduce((sum, o) => sum + o.totalCost, 0);
      const deliveryLoss = calcDeliveryLoss(deliveredOrders);

      data.push({
        label,
        date,
        revenue,
        profit: revenue - cost - deliveryLoss,
        orders: periodOrders.length,
      });
    }

    return data;
  }, [orders, selectedPeriod, baseDeliveryByProvince]);

  const maxRevenue = Math.max(...getHistoricalData.map(d => d.revenue), 1);

  if (loading && orders.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <PlanetIcon hue={260} size={48}>
          <BarChart3 size={22} />
        </PlanetIcon>
        <div>
          <h1 className="text-2xl font-bold text-foreground">🧿 التقارير المالية</h1>
          <p className="text-sm text-muted-foreground">تتبع الإيرادات والأرباح</p>
        </div>
      </div>

      {/* Period Tabs */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <Tabs value={selectedPeriod} onValueChange={(v) => setSelectedPeriod(v as PeriodType)}>
          <TabsList 
            className="grid grid-cols-4 bg-secondary/50"
            style={{ borderRadius: '30px' }}
          >
            <TabsTrigger 
              value="daily" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              style={{ borderRadius: '25px' }}
            >
              يومي
            </TabsTrigger>
            <TabsTrigger 
              value="monthly"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              style={{ borderRadius: '25px' }}
            >
              شهري
            </TabsTrigger>
            <TabsTrigger 
              value="yearly"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              style={{ borderRadius: '25px' }}
            >
              سنوي
            </TabsTrigger>
            <TabsTrigger 
              value="custom"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              style={{ borderRadius: '25px' }}
            >
              مخصص
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {selectedPeriod === 'custom' && (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2" style={{ borderRadius: '15px' }}>
                <Filter size={16} />
                {customStartDate && customEndDate 
                  ? `${format(parseISO(customStartDate), 'dd/MM')} - ${format(parseISO(customEndDate), 'dd/MM/yyyy')}`
                  : 'اختر الفترة'
                }
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" style={{ borderRadius: '20px' }}>
              <div className="space-y-4">
                <div>
                  <Label>من تاريخ</Label>
                  <Input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="mt-1"
                    style={{ borderRadius: '10px' }}
                  />
                </div>
                <div>
                  <Label>إلى تاريخ</Label>
                  <Input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="mt-1"
                    style={{ borderRadius: '10px' }}
                  />
                </div>
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {/* Current Period Info Card */}
      <Card 
        className="mb-6 bg-gradient-to-l from-primary/5 to-transparent border-primary/20"
        style={{ borderRadius: '25px' }}
      >
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <PlanetIcon hue={210} size={44}>
              <Calendar size={18} />
            </PlanetIcon>
            <div>
              <p className="text-sm text-muted-foreground">فترة التقرير</p>
              <p className="font-bold text-foreground">{stats.periodLabel}</p>
              <p className="text-xs text-muted-foreground">{stats.dateRange}</p>
            </div>
          </div>
        </CardContent>
      </Card>
            <div>
              <p className="text-sm text-muted-foreground">فترة التقرير</p>
              <p className="font-bold text-foreground">{stats.periodLabel}</p>
              <p className="text-xs text-muted-foreground">{stats.dateRange}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div 
                className="p-3 bg-primary/10"
                style={{ borderRadius: '50%' }}
              >
                <DollarSign size={24} className="text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">الإيرادات</p>
                <p className="text-2xl font-bold text-foreground">{stats.revenue.toLocaleString()} د.ع</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div 
                className="p-3 bg-success/10"
                style={{ borderRadius: '50%' }}
              >
                <TrendingUp size={24} className="text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">صافي الربح</p>
                <p className="text-2xl font-bold text-success">{stats.netProfit.toLocaleString()} د.ع</p>
                <p className="text-xs text-muted-foreground">هامش الربح: {stats.profitMargin}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div 
                className="p-3 bg-secondary"
                style={{ borderRadius: '50%' }}
              >
                <Package size={24} className="text-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">الطلبات</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalOrders}</p>
                <p className="text-xs text-muted-foreground">تم التوصيل: {stats.deliveredCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div 
                className="p-3 bg-accent/20"
                style={{ borderRadius: '50%' }}
              >
                <Truck size={24} className="text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">كلفة التوصيل</p>
                <p className="text-2xl font-bold text-accent">{stats.deliveryCost.toLocaleString()} د.ع</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cost & Cancelled/Returned */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="border-warning/20" style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-warning/10" style={{ borderRadius: '50%' }}>
                <Truck size={24} className="text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">خسارة خصم التوصيل</p>
                <p className="text-2xl font-bold text-warning">-{stats.deliveryDiscountLoss.toLocaleString()} د.ع</p>
                <p className="text-xs text-muted-foreground">مخصومة من الأرباح</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div 
                className="p-3 bg-destructive/10"
                style={{ borderRadius: '50%' }}
              >
                <TrendingDown size={24} className="text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">تكلفة المنتجات</p>
                <p className="text-2xl font-bold text-foreground">{stats.cost.toLocaleString()} د.ع</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-destructive/20" style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div 
                className="p-3 bg-destructive/10"
                style={{ borderRadius: '50%' }}
              >
                <XCircle size={24} className="text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">الطلبات الملغية</p>
                <p className="text-2xl font-bold text-destructive">{stats.cancelledCount}</p>
                <p className="text-sm text-muted-foreground">قيمة: {stats.cancelledRevenue.toLocaleString()} د.ع</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-warning/20" style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div 
                className="p-3 bg-warning/10"
                style={{ borderRadius: '50%' }}
              >
                <RotateCcw size={24} className="text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">المرتجعات</p>
                <p className="text-2xl font-bold text-warning">{stats.returnedCount}</p>
                <p className="text-sm text-muted-foreground">قيمة: {stats.returnedRevenue.toLocaleString()} د.ع</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card style={{ borderRadius: '25px' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud size={20} className="text-primary fill-primary/20" />
            تحليل الفترة السابقة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {getHistoricalData.map((data, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{data.label}</span>
                    {data.date && <span className="text-xs text-muted-foreground">({data.date})</span>}
                  </div>
                  <div className="flex gap-4 text-muted-foreground">
                    <span>طلبات: {data.orders}</span>
                    <span className="text-success">ربح: {data.profit.toLocaleString()} د.ع</span>
                  </div>
                </div>
                <div 
                  className="h-8 bg-secondary overflow-hidden relative"
                  style={{ borderRadius: '20px' }}
                >
                  <div
                    className="h-full bg-gradient-to-l from-primary to-primary/60 transition-all duration-500"
                    style={{ 
                      width: `${(data.revenue / maxRevenue) * 100}%`,
                      borderRadius: '20px',
                    }}
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium">
                    {data.revenue.toLocaleString()} د.ع
                  </span>
                </div>
              </div>
            ))}
          </div>

          {getHistoricalData.every(d => d.revenue === 0) && (
            <div className="text-center py-8">
              <Cloud size={48} className="text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">لا توجد بيانات في هذه الفترة</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Reports;