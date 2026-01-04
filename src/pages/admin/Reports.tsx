import { useState, useMemo } from 'react';
import { Cloud, TrendingUp, TrendingDown, DollarSign, Package, XCircle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStore } from '@/context/StoreContext';
import { format, startOfDay, startOfMonth, startOfYear, isAfter, isBefore, addDays, addMonths, addYears } from 'date-fns';
import { ar } from 'date-fns/locale';

type PeriodType = 'daily' | 'monthly' | 'yearly';

const Reports = () => {
  const { orders } = useStore();
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('monthly');

  const stats = useMemo(() => {
    const now = new Date();
    let startDate: Date;
    let periodLabel: string;

    switch (selectedPeriod) {
      case 'daily':
        startDate = startOfDay(now);
        periodLabel = format(now, 'dd MMMM yyyy', { locale: ar });
        break;
      case 'monthly':
        startDate = startOfMonth(now);
        periodLabel = format(now, 'MMMM yyyy', { locale: ar });
        break;
      case 'yearly':
        startDate = startOfYear(now);
        periodLabel = format(now, 'yyyy', { locale: ar });
        break;
    }

    const periodOrders = orders.filter(order => 
      isAfter(new Date(order.createdAt), startDate) || 
      format(new Date(order.createdAt), 'yyyy-MM-dd') === format(startDate, 'yyyy-MM-dd')
    );

    const deliveredOrders = periodOrders.filter(o => o.status === 'delivered');
    const cancelledOrders = periodOrders.filter(o => o.status === 'cancelled');
    const returnedOrders = periodOrders.filter(o => o.status === 'returned');

    const revenue = deliveredOrders.reduce((sum, o) => sum + o.totalPrice, 0);
    const cost = deliveredOrders.reduce((sum, o) => sum + o.totalCost, 0);
    const profit = revenue - cost;

    const cancelledRevenue = cancelledOrders.reduce((sum, o) => sum + o.totalPrice, 0);
    const returnedRevenue = returnedOrders.reduce((sum, o) => sum + o.totalPrice, 0);

    return {
      periodLabel,
      totalOrders: periodOrders.length,
      deliveredCount: deliveredOrders.length,
      cancelledCount: cancelledOrders.length,
      returnedCount: returnedOrders.length,
      revenue,
      cost,
      profit,
      cancelledRevenue,
      returnedRevenue,
      profitMargin: revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : 0,
    };
  }, [orders, selectedPeriod]);

  const getHistoricalData = useMemo(() => {
    const data: { label: string; revenue: number; profit: number; orders: number }[] = [];
    const now = new Date();

    const periods = selectedPeriod === 'daily' ? 7 : selectedPeriod === 'monthly' ? 6 : 3;

    for (let i = periods - 1; i >= 0; i--) {
      let startDate: Date;
      let endDate: Date;
      let label: string;

      switch (selectedPeriod) {
        case 'daily':
          startDate = startOfDay(addDays(now, -i));
          endDate = addDays(startDate, 1);
          label = format(startDate, 'EEE', { locale: ar });
          break;
        case 'monthly':
          startDate = startOfMonth(addMonths(now, -i));
          endDate = addMonths(startDate, 1);
          label = format(startDate, 'MMM', { locale: ar });
          break;
        case 'yearly':
          startDate = startOfYear(addYears(now, -i));
          endDate = addYears(startDate, 1);
          label = format(startDate, 'yyyy');
          break;
      }

      const periodOrders = orders.filter(order => {
        const orderDate = new Date(order.createdAt);
        return (isAfter(orderDate, startDate) || format(orderDate, 'yyyy-MM-dd') === format(startDate, 'yyyy-MM-dd')) && 
               isBefore(orderDate, endDate);
      });

      const deliveredOrders = periodOrders.filter(o => o.status === 'delivered');
      const revenue = deliveredOrders.reduce((sum, o) => sum + o.totalPrice, 0);
      const cost = deliveredOrders.reduce((sum, o) => sum + o.totalCost, 0);

      data.push({
        label,
        revenue,
        profit: revenue - cost,
        orders: periodOrders.length,
      });
    }

    return data;
  }, [orders, selectedPeriod]);

  const maxRevenue = Math.max(...getHistoricalData.map(d => d.revenue), 1);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <Cloud size={28} className="text-primary fill-primary/20" />
        <h1 className="text-2xl font-bold text-foreground">التقارير المالية</h1>
      </div>

      {/* Period Tabs */}
      <Tabs value={selectedPeriod} onValueChange={(v) => setSelectedPeriod(v as PeriodType)} className="mb-6">
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="daily">يومي</TabsTrigger>
          <TabsTrigger value="monthly">شهري</TabsTrigger>
          <TabsTrigger value="yearly">سنوي</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Current Period Label */}
      <p className="text-muted-foreground mb-6">
        تقرير: <span className="font-bold text-foreground">{stats.periodLabel}</span>
      </p>

      {/* Stats Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-xl">
                <DollarSign size={24} className="text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">الإيرادات</p>
                <p className="text-2xl font-bold text-foreground">{stats.revenue} ر.س</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-success/10 rounded-xl">
                <TrendingUp size={24} className="text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">صافي الربح</p>
                <p className="text-2xl font-bold text-success">{stats.profit} ر.س</p>
                <p className="text-xs text-muted-foreground">هامش الربح: {stats.profitMargin}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-secondary rounded-xl">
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

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-destructive/10 rounded-xl">
                <TrendingDown size={24} className="text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">التكلفة</p>
                <p className="text-2xl font-bold text-foreground">{stats.cost} ر.س</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cancelled & Returned */}
      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        <Card className="border-destructive/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-destructive/10 rounded-xl">
                <XCircle size={24} className="text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">الطلبات الملغية</p>
                <p className="text-2xl font-bold text-destructive">{stats.cancelledCount}</p>
                <p className="text-sm text-muted-foreground">قيمة: {stats.cancelledRevenue} ر.س</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-warning/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-warning/10 rounded-xl">
                <RotateCcw size={24} className="text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">المرتجعات</p>
                <p className="text-2xl font-bold text-warning">{stats.returnedCount}</p>
                <p className="text-sm text-muted-foreground">قيمة: {stats.returnedRevenue} ر.س</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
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
                  <span className="font-medium">{data.label}</span>
                  <div className="flex gap-4 text-muted-foreground">
                    <span>طلبات: {data.orders}</span>
                    <span className="text-success">ربح: {data.profit} ر.س</span>
                  </div>
                </div>
                <div className="h-8 bg-secondary rounded-lg overflow-hidden relative">
                  <div
                    className="h-full bg-gradient-to-l from-primary to-primary/60 rounded-lg transition-all duration-500"
                    style={{ width: `${(data.revenue / maxRevenue) * 100}%` }}
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium">
                    {data.revenue} ر.س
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
