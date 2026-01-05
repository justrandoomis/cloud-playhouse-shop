import { useState } from 'react';
import { Truck, Cloud, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStore } from '@/context/StoreContext';
import { useToast } from '@/hooks/use-toast';

const DeliveryPrices = () => {
  const { toast } = useToast();
  const { deliveryPrices, updateDeliveryPrice } = useStore();
  const [localPrices, setLocalPrices] = useState<Record<string, string>>(
    Object.fromEntries(
      Object.entries(deliveryPrices).map(([k, v]) => [k, v.toString()])
    )
  );

  const handleSave = () => {
    Object.entries(localPrices).forEach(([province, price]) => {
      updateDeliveryPrice(province, parseInt(price) || 0);
    });
    toast({ title: 'تم حفظ أسعار التوصيل بنجاح' });
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="flex items-center gap-3">
          <div 
            className="p-3 bg-primary/10"
            style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
          >
            <Truck size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">أسعار التوصيل</h1>
            <p className="text-sm text-muted-foreground">إدارة أسعار التوصيل حسب المحافظة</p>
          </div>
        </div>

        <Button onClick={handleSave} className="gap-2" style={{ borderRadius: '20px' }}>
          <Save size={18} />
          حفظ التغييرات
        </Button>
      </div>

      {/* Provinces Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(localPrices).map(([province, price]) => (
          <Card key={province} style={{ borderRadius: '20px' }}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="p-2 bg-muted"
                    style={{ borderRadius: '50%' }}
                  >
                    <Cloud size={16} className="text-primary" />
                  </div>
                  <span className="font-medium">{province}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={price}
                    onChange={(e) => setLocalPrices({ ...localPrices, [province]: e.target.value })}
                    className="w-28 text-center"
                    dir="ltr"
                    style={{ borderRadius: '12px' }}
                  />
                  <span className="text-sm text-muted-foreground">د.ع</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default DeliveryPrices;