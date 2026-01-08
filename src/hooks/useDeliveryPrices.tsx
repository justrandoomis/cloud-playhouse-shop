import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export interface DeliveryPrice {
  id: string;
  province: string;
  price: number;
}

export const useDeliveryPrices = () => {
  const { toast } = useToast();
  const [deliveryPrices, setDeliveryPrices] = useState<DeliveryPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDeliveryPrices = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('delivery_prices')
        .select('*')
        .order('province');

      if (fetchError) throw fetchError;

      setDeliveryPrices(data?.map(d => ({
        id: d.id,
        province: d.province,
        price: Number(d.price),
      })) || []);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching delivery prices:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateDeliveryPrice = async (province: string, price: number) => {
    try {
      // Check if province exists
      const existing = deliveryPrices.find(d => d.province === province);
      
      if (existing) {
        const { error: updateError } = await supabase
          .from('delivery_prices')
          .update({ price })
          .eq('id', existing.id);

        if (updateError) throw updateError;

        setDeliveryPrices(prev => prev.map(d => 
          d.province === province ? { ...d, price } : d
        ));
      } else {
        const { data, error: insertError } = await supabase
          .from('delivery_prices')
          .insert({ province, price })
          .select()
          .single();

        if (insertError) throw insertError;

        setDeliveryPrices(prev => [...prev, {
          id: data.id,
          province: data.province,
          price: Number(data.price),
        }]);
      }

      return { success: true };
    } catch (err: any) {
      console.error('Error updating delivery price:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث سعر التوصيل', variant: 'destructive' });
      return { success: false, error: err.message };
    }
  };

  const getDeliveryPrice = (province: string): number => {
    const found = deliveryPrices.find(d => d.province === province);
    return found?.price ?? 7000; // Default price
  };

  useEffect(() => {
    fetchDeliveryPrices();
  }, []);

  return { 
    deliveryPrices, 
    loading, 
    error, 
    refetch: fetchDeliveryPrices, 
    updateDeliveryPrice,
    getDeliveryPrice
  };
};
