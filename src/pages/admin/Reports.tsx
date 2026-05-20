import { useState, useMemo } from 'react';
import { BarChart3, TrendingUp, TrendingDown, DollarSign, Package, XCircle, RotateCcw, Calendar, Cloud, Truck, Filter, FileText, Pencil, Check, X, Loader2, Megaphone, Plus, Trash2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import OrderExtraCostsDialog from '@/components/admin/OrderExtraCostsDialog';
import { usePeriodExpenses, CATEGORY_LABELS, type ExpenseCategory } from '@/hooks/usePeriodExpenses';
import type { OrderExtraCost } from '@/types';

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

type EditableNumberProps = {
  value: number;
  onSave: (v: number) => Promise<boolean | void>;
  className?: string;
  prefix?: string;
};
const EditableNumber = ({ value, onSave, className, prefix }: EditableNumberProps) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string>(String(value));
  const [saving, setSaving] = useState(false);

  const start = () => {
    setDraft(String(value));
    setEditing(true);
  };
  const cancel = () => setEditing(false);
  const save = async () => {
    const num = Number(draft.replace(/,/g, ''));
    if (Number.isNaN(num) || num < 0) {
      toast({ title: 'قيمة غير صالحة', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const ok = await onSave(num);
      if (ok !== false) setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className="flex items-center gap-1 min-w-[140px]">
        <Input
          autoFocus
          type="number"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') cancel();
          }}
          className="h-8 px-2 text-sm"
          style={{ borderRadius: '10px' }}
        />
        <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={save} disabled={saving}>
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        </Button>
        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={cancel} disabled={saving}>
          <X size={14} />
        </Button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={start}
      className={`group inline-flex items-center gap-1.5 hover:bg-secondary/60 px-2 py-1 rounded-lg transition-colors ${className || ''}`}
    >
      <span>{prefix}{value.toLocaleString()}</span>
      <Pencil size={12} className="opacity-40 group-hover:opacity-100 transition-opacity" />
    </button>
  );
};

const Reports = () => {
  const { orders, loading, updateOrderDetails } = useAdminOrders();
  const { deliveryPrices } = useDeliveryPrices();
  const { expenses, addExpense, deleteExpense } = usePeriodExpenses();
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('monthly');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [mainTab, setMainTab] = useState<'financial' | 'details' | 'expenses'>('financial');
  const [detailsPage, setDetailsPage] = useState(1);
  const PAGE_SIZE = 50;

  // Per-order extra-costs dialog
  const [extraCostsOrderId, setExtraCostsOrderId] = useState<string | null>(null);

  // Period expense add dialog
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [newExpense, setNewExpense] = useState<{ date: string; category: ExpenseCategory; description: string; amount: string }>({
    date: new Date().toISOString().slice(0, 10),
    category: 'promotion',
    description: '',
    amount: '',
  });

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

    const sumExtra = (arr: OrderExtraCost[] | undefined) =>
      (arr || []).reduce((s, it) => s + (Number(it.amount) || 0), 0);

    const extraOrderCostsTotal = deliveredOrders.reduce((s, o) => s + sumExtra(o.extraCosts), 0);

    // Period expenses inside selected range
    const periodExpensesList = expenses.filter(e => {
      const d = new Date(e.expenseDate + 'T00:00:00');
      return (isAfter(d, startDate) || format(d, 'yyyy-MM-dd') === format(startDate, 'yyyy-MM-dd')) &&
             (isBefore(d, endDate) || format(d, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd'));
    });
    const periodExpensesTotal = periodExpensesList.reduce((s, e) => s + e.amount, 0);
    const promotionCostsTotal = extraOrderCostsTotal + periodExpensesTotal;

    const netProfit = revenue - cost - deliveryDiscountLoss - promotionCostsTotal;

    const cancelledRevenue = cancelledOrders.reduce((sum, o) => sum + o.totalPrice, 0);
    const returnedRevenue = returnedOrders.reduce((sum, o) => sum + o.totalPrice, 0);

    // Per-order detailed breakdown for delivered orders
    const orderBreakdown = deliveredOrders
      .map(o => {
        const base = baseDeliveryByProvince.get(o.province);
        const deliveryLoss = base !== undefined ? Math.max(0, base - (o.deliveryPrice || 0)) : 0;
        const itemsRevenue = o.totalPrice - o.deliveryPrice;
        const extras = sumExtra(o.extraCosts);
        const profit = itemsRevenue - o.totalCost - deliveryLoss - extras;
        return {
          id: o.id,
          createdAt: o.createdAt,
          customerName: o.customerName,
          province: o.province,
          totalPrice: o.totalPrice,
          deliveryPrice: o.deliveryPrice,
          deliveryLoss,
          totalCost: o.totalCost,
          extraCosts: o.extraCosts || [],
          extraCostsTotal: extras,
          profit,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      periodLabel,
      dateRange,
      startDate,
      endDate,
      totalOrders: periodOrders.length,
      deliveredCount: deliveredOrders.length,
      cancelledCount: cancelledOrders.length,
      returnedCount: returnedOrders.length,
      revenue,
      cost,
      deliveryCost,
      deliveryDiscountLoss,
      extraOrderCostsTotal,
      periodExpensesTotal,
      periodExpensesList,
      promotionCostsTotal,
      netProfit,
      cancelledRevenue,
      returnedRevenue,
      profitMargin: revenue > 0 ? ((netProfit / revenue) * 100).toFixed(1) : 0,
      orderBreakdown,
    };
  }, [orders, expenses, selectedPeriod, customStartDate, customEndDate, baseDeliveryByProvince]);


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
      const extras = deliveredOrders.reduce(
        (s, o) => s + (o.extraCosts || []).reduce((x, c) => x + (Number(c.amount) || 0), 0),
        0
      );
      const periodExp = expenses
        .filter(e => {
          const d = new Date(e.expenseDate + 'T00:00:00');
          return (isAfter(d, startDate) || format(d, 'yyyy-MM-dd') === format(startDate, 'yyyy-MM-dd')) &&
                 isBefore(d, endDate);
        })
        .reduce((s, e) => s + e.amount, 0);

      data.push({
        label,
        date,
        revenue,
        profit: revenue - cost - deliveryLoss - extras - periodExp,
        orders: periodOrders.length,
      });
    }

    return data;
  }, [orders, expenses, selectedPeriod, baseDeliveryByProvince]);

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

      {/* Main Tabs: Financial Reports / Order Details / Expenses */}
      <Tabs value={mainTab} onValueChange={(v) => setMainTab(v as 'financial' | 'details' | 'expenses')} className="mb-6">
        <TabsList className="grid grid-cols-3 bg-secondary/50 w-full max-w-2xl" style={{ borderRadius: '30px' }}>
          <TabsTrigger value="financial" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm" style={{ borderRadius: '25px' }}>
            التقارير المالية
          </TabsTrigger>
          <TabsTrigger value="details" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm" style={{ borderRadius: '25px' }}>
            تفاصيل الطلبات
          </TabsTrigger>
          <TabsTrigger value="expenses" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm" style={{ borderRadius: '25px' }}>
            مصاريف عامة
          </TabsTrigger>
        </TabsList>

        <TabsContent value="financial" className="mt-6">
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

      {/* Stats Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <PlanetIcon hue={210}>
                <DollarSign size={22} />
              </PlanetIcon>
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
              <PlanetIcon hue={140}>
                <TrendingUp size={22} />
              </PlanetIcon>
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
              <PlanetIcon hue={280}>
                <Package size={22} />
              </PlanetIcon>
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
              <PlanetIcon hue={30}>
                <Truck size={22} />
              </PlanetIcon>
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
              <PlanetIcon hue={45}>
                <Truck size={22} />
              </PlanetIcon>
              <div>
                <p className="text-sm text-muted-foreground">خسارة خصم التوصيل</p>
                <p className="text-2xl font-bold text-warning">-{stats.deliveryDiscountLoss.toLocaleString()} د.ع</p>
                <p className="text-xs text-muted-foreground">مخصومة من الأرباح</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-warning/30" style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <PlanetIcon hue={20}>
                <Megaphone size={22} />
              </PlanetIcon>
              <div>
                <p className="text-sm text-muted-foreground">تكاليف الترويج/الإضافية</p>
                <p className="text-2xl font-bold text-warning">-{stats.promotionCostsTotal.toLocaleString()} د.ع</p>
                <p className="text-xs text-muted-foreground">
                  طلبات: {stats.extraOrderCostsTotal.toLocaleString()} · عامة: {stats.periodExpensesTotal.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card style={{ borderRadius: '25px' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <PlanetIcon hue={0}>
                <TrendingDown size={22} />
              </PlanetIcon>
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
              <PlanetIcon hue={355}>
                <XCircle size={22} />
              </PlanetIcon>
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
              <PlanetIcon hue={50}>
                <RotateCcw size={22} />
              </PlanetIcon>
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
        </TabsContent>

        <TabsContent value="details" className="mt-6 -mx-3 sm:-mx-4 md:-mx-6">
          {(() => {
            const totalPages = Math.max(1, Math.ceil(stats.orderBreakdown.length / PAGE_SIZE));
            const currentPage = Math.min(detailsPage, totalPages);
            const startIdx = (currentPage - 1) * PAGE_SIZE;
            const pageItems = stats.orderBreakdown.slice(startIdx, startIdx + PAGE_SIZE);

            const handleSave = async (orderId: string, field: 'totalPrice' | 'deliveryPrice' | 'totalCost', value: number) => {
              const ok = await updateOrderDetails(orderId, { [field]: value } as any);
              if (ok) toast({ title: 'تم الحفظ', description: 'تم تحديث القيمة بنجاح' });
              return ok;
            };

            return (
              <div className="px-2 sm:px-3 md:px-4">
                <div className="flex items-center gap-3 mb-4">
                  <PlanetIcon hue={195} size={44}>
                    <FileText size={18} />
                  </PlanetIcon>
                  <div>
                    <p className="font-bold text-foreground">تفاصيل الطلبات (داخلي)</p>
                    <p className="text-xs text-muted-foreground">
                      {stats.orderBreakdown.length} طلب موصول · اضغط أي رقم لتعديله
                    </p>
                  </div>
                </div>

                {stats.orderBreakdown.length === 0 ? (
                  <p className="text-center text-muted-foreground py-6">لا توجد طلبات موصولة في هذه الفترة</p>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-secondary/40 border-b border-border">
                            <TableHead className="text-right">الطلب</TableHead>
                            <TableHead className="text-right">التاريخ</TableHead>
                            <TableHead className="text-right">الزبون</TableHead>
                            <TableHead className="text-right">المجموع الكلي</TableHead>
                            <TableHead className="text-right">التوصيل</TableHead>
                            <TableHead className="text-right">خصم التوصيل</TableHead>
                            <TableHead className="text-right">التكلفة</TableHead>
                            <TableHead className="text-right">تكاليف إضافية</TableHead>
                            <TableHead className="text-right">الربح الصافي</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pageItems.map((o) => (
                            <TableRow key={o.id}>
                              <TableCell className="font-mono text-xs">{o.id}</TableCell>
                              <TableCell className="text-xs whitespace-nowrap">
                                {format(new Date(o.createdAt), 'dd/MM/yyyy', { locale: ar })}
                              </TableCell>
                              <TableCell className="text-xs">
                                <div>{o.customerName}</div>
                                <div className="text-muted-foreground">{o.province}</div>
                              </TableCell>
                              <TableCell className="font-semibold">
                                <EditableNumber
                                  value={o.totalPrice}
                                  onSave={(v) => handleSave(o.id, 'totalPrice', v)}
                                />
                              </TableCell>
                              <TableCell className="text-accent">
                                <EditableNumber
                                  value={o.deliveryPrice}
                                  onSave={(v) => handleSave(o.id, 'deliveryPrice', v)}
                                />
                              </TableCell>
                              <TableCell className={o.deliveryLoss > 0 ? 'text-warning' : 'text-muted-foreground'}>
                                {o.deliveryLoss > 0 ? `-${o.deliveryLoss.toLocaleString()}` : '0'}
                              </TableCell>
                              <TableCell className="text-destructive">
                                <EditableNumber
                                  value={o.totalCost}
                                  onSave={(v) => handleSave(o.id, 'totalCost', v)}
                                />
                              </TableCell>
                              <TableCell>
                                <button
                                  type="button"
                                  onClick={() => setExtraCostsOrderId(o.id)}
                                  className="inline-flex items-center gap-1.5 hover:bg-secondary/60 px-2 py-1 rounded-lg transition-colors"
                                >
                                  <span className={o.extraCostsTotal > 0 ? 'text-warning font-semibold' : 'text-muted-foreground'}>
                                    {o.extraCostsTotal > 0 ? `-${o.extraCostsTotal.toLocaleString()}` : '0'}
                                  </span>
                                  <Megaphone size={12} className="opacity-50" />
                                </button>
                              </TableCell>
                              <TableCell className={o.profit >= 0 ? 'text-success font-bold' : 'text-destructive font-bold'}>
                                {o.profit.toLocaleString()}
                              </TableCell>
                            </TableRow>
                          ))}
                          <TableRow className="bg-primary/5 font-bold border-t-2 border-primary/20">
                            <TableCell colSpan={3} className="text-right">إجمالي الفترة</TableCell>
                            <TableCell>{stats.orderBreakdown.reduce((s, o) => s + o.totalPrice, 0).toLocaleString()}</TableCell>
                            <TableCell className="text-accent">{stats.deliveryCost.toLocaleString()}</TableCell>
                            <TableCell className="text-warning">-{stats.deliveryDiscountLoss.toLocaleString()}</TableCell>
                            <TableCell className="text-destructive">{stats.cost.toLocaleString()}</TableCell>
                            <TableCell className="text-warning">-{stats.extraOrderCostsTotal.toLocaleString()}</TableCell>
                            <TableCell className="text-success">{stats.netProfit.toLocaleString()}</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>


                    <div className="flex items-center justify-between mt-4 flex-wrap gap-3 px-2">
                      <p className="text-sm text-muted-foreground">
                        صفحة {currentPage} من {totalPages} · عرض {pageItems.length} من {stats.orderBreakdown.length} طلب
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailsPage(p => Math.max(1, p - 1))}
                          disabled={currentPage <= 1}
                          style={{ borderRadius: '15px' }}
                        >
                          السابق
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailsPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage >= totalPages}
                          style={{ borderRadius: '15px' }}
                        >
                          التالي
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })()}
        </TabsContent>

        <TabsContent value="expenses" className="mt-6">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <PlanetIcon hue={20} size={44}>
                <Megaphone size={18} />
              </PlanetIcon>
              <div>
                <p className="font-bold text-foreground">المصاريف العامة للفترة</p>
                <p className="text-xs text-muted-foreground">
                  {stats.periodExpensesList.length} مصروف · المجموع: -{stats.periodExpensesTotal.toLocaleString()} د.ع
                </p>
              </div>
            </div>
            <Button onClick={() => setExpenseDialogOpen(true)} className="gap-2" style={{ borderRadius: '15px' }}>
              <Plus size={16} /> إضافة مصروف
            </Button>
          </div>

          {stats.periodExpensesList.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">لا توجد مصاريف في هذه الفترة</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/40">
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">الفئة</TableHead>
                    <TableHead className="text-right">الوصف</TableHead>
                    <TableHead className="text-right">المبلغ</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.periodExpensesList.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="text-xs whitespace-nowrap">{e.expenseDate}</TableCell>
                      <TableCell className="text-xs">{CATEGORY_LABELS[e.category]}</TableCell>
                      <TableCell className="text-xs">{e.description || '-'}</TableCell>
                      <TableCell className="text-warning font-semibold">-{e.amount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteExpense(e.id)}>
                          <Trash2 size={14} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-primary/5 font-bold border-t-2 border-primary/20">
                    <TableCell colSpan={3} className="text-right">الإجمالي</TableCell>
                    <TableCell className="text-warning">-{stats.periodExpensesTotal.toLocaleString()}</TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Per-order extra costs dialog */}
      {extraCostsOrderId && (() => {
        const ord = orders.find(o => o.id === extraCostsOrderId);
        return (
          <OrderExtraCostsDialog
            open={!!extraCostsOrderId}
            onOpenChange={(v) => !v && setExtraCostsOrderId(null)}
            orderId={extraCostsOrderId}
            initial={ord?.extraCosts || []}
            onSave={async (id, items) => updateOrderDetails(id, { extraCosts: items })}
          />
        );
      })()}

      {/* Add general expense dialog */}
      <Dialog open={expenseDialogOpen} onOpenChange={setExpenseDialogOpen}>
        <DialogContent className="max-w-md" style={{ borderRadius: '24px' }}>
          <DialogHeader>
            <DialogTitle>إضافة مصروف عام</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>التاريخ</Label>
              <Input type="date" value={newExpense.date} onChange={(e) => setNewExpense(s => ({ ...s, date: e.target.value }))} style={{ borderRadius: '12px' }} />
            </div>
            <div>
              <Label>الفئة</Label>
              <Select value={newExpense.category} onValueChange={(v) => setNewExpense(s => ({ ...s, category: v as ExpenseCategory }))}>
                <SelectTrigger style={{ borderRadius: '12px' }}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="promotion">ترويج</SelectItem>
                  <SelectItem value="ads">إعلانات</SelectItem>
                  <SelectItem value="other">أخرى</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>الوصف</Label>
              <Input maxLength={200} placeholder="وصف اختياري" value={newExpense.description} onChange={(e) => setNewExpense(s => ({ ...s, description: e.target.value }))} style={{ borderRadius: '12px' }} />
            </div>
            <div>
              <Label>المبلغ (د.ع)</Label>
              <Input type="number" min={0} value={newExpense.amount} onChange={(e) => setNewExpense(s => ({ ...s, amount: e.target.value }))} style={{ borderRadius: '12px' }} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExpenseDialogOpen(false)} style={{ borderRadius: '14px' }}>إلغاء</Button>
            <Button
              style={{ borderRadius: '14px' }}
              onClick={async () => {
                const amt = Number(newExpense.amount);
                if (!amt || amt <= 0) { toast({ title: 'أدخل مبلغاً صحيحاً', variant: 'destructive' }); return; }
                const ok = await addExpense({
                  expenseDate: newExpense.date,
                  category: newExpense.category,
                  description: newExpense.description,
                  amount: amt,
                });
                if (ok) {
                  setExpenseDialogOpen(false);
                  setNewExpense({ date: new Date().toISOString().slice(0, 10), category: 'promotion', description: '', amount: '' });
                }
              }}
            >حفظ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Reports;