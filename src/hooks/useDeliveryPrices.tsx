import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { deliveryFee } from '../../supabase/functions/_shared/checkout';
import { useToast } from './use-toast';

export interface DeliveryTier {
  id: string;
  minOrderValue: number;
  deliveryPrice: number;
}

export interface DeliveryPrice {
  id: string;
  province: string;
  price: number;
  isException: boolean;
}

export const useDeliveryPrices = () => {
  const { toast } = useToast();
  const [deliveryPrices, setDeliveryPrices] = useState<DeliveryPrice[]>([]);
  const [deliveryTiers, setDeliveryTiers] = useState<DeliveryTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDeliveryPrices = async () => {
    try {
      setLoading(true);
      const [pricesResult, tiersResult] = await Promise.all([
        supabase.from('delivery_prices').select('*').order('province'),
        supabase.from('delivery_tiers').select('*').order('min_order_value', { ascending: true }),
      ]);

      if (pricesResult.error) throw pricesResult.error;
      if (tiersResult.error) throw tiersResult.error;

      setDeliveryPrices(pricesResult.data?.map(d => ({
        id: d.id,
        province: d.province,
        price: Number(d.price),
        isException: d.is_exception || false,
      })) || []);

      setDeliveryTiers((tiersResult.data || []).map((t) => ({
        id: t.id,
        minOrderValue: Number(t.min_order_value),
        deliveryPrice: Number(t.delivery_price),
      })));

      setError(null);
    } catch (err) {
      console.error('Error fetching delivery data:', err);
      setError((err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  };

  const updateDeliveryPrice = async (province: string, price: number) => {
    try {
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
          isException: false,
        }]);
      }
      return { success: true };
    } catch (err) {
      console.error('Error updating delivery price:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث سعر التوصيل', variant: 'destructive' });
      return { success: false, error: (err instanceof Error ? err.message : String(err)) };
    }
  };

  const setProvinceException = async (province: string, price: number, isException: boolean) => {
    try {
      const existing = deliveryPrices.find(d => d.province === province);
      
      if (existing) {
        const { error: updateError } = await supabase
          .from('delivery_prices')
          .update({ price, is_exception: isException })
          .eq('id', existing.id);
        if (updateError) throw updateError;
        setDeliveryPrices(prev => prev.map(d => 
          d.province === province ? { ...d, price, isException } : d
        ));
      } else {
        const { data, error: insertError } = await supabase
          .from('delivery_prices')
          .insert({ province, price, is_exception: isException })
          .select()
          .single();
        if (insertError) throw insertError;
        setDeliveryPrices(prev => [...prev, {
          id: data.id,
          province: data.province,
          price: Number(data.price),
          isException,
        }]);
      }
      return { success: true };
    } catch (err) {
      console.error('Error setting province exception:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث استثناء المحافظة', variant: 'destructive' });
      return { success: false, error: (err instanceof Error ? err.message : String(err)) };
    }
  };

  const removeProvinceException = async (province: string) => {
    try {
      const existing = deliveryPrices.find(d => d.province === province);
      if (existing) {
        const { error: updateError } = await supabase
          .from('delivery_prices')
          .update({ is_exception: false })
          .eq('id', existing.id);
        if (updateError) throw updateError;
        setDeliveryPrices(prev => prev.map(d => 
          d.province === province ? { ...d, isException: false } : d
        ));
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err instanceof Error ? err.message : String(err)) };
    }
  };

  // Add a delivery tier
  const addDeliveryTier = async (minOrderValue: number, deliveryPrice: number) => {
    try {
      const { data, error: insertError } = await supabase
        .from('delivery_tiers')
        .insert({ min_order_value: minOrderValue, delivery_price: deliveryPrice })
        .select()
        .single();
      if (insertError) throw insertError;
      const newTier = { id: data.id, minOrderValue: Number(data.min_order_value), deliveryPrice: Number(data.delivery_price) };
      setDeliveryTiers(prev => [...prev, newTier].sort((a, b) => a.minOrderValue - b.minOrderValue));
      return { success: true };
    } catch (err) {
      toast({ title: 'خطأ', description: 'فشل في إضافة شريحة التوصيل', variant: 'destructive' });
      return { success: false, error: (err instanceof Error ? err.message : String(err)) };
    }
  };

  // Delete a delivery tier
  const deleteDeliveryTier = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('delivery_tiers')
        .delete()
        .eq('id', id);
      if (deleteError) throw deleteError;
      setDeliveryTiers(prev => prev.filter(t => t.id !== id));
      return { success: true };
    } catch (err) {
      toast({ title: 'خطأ', description: 'فشل في حذف شريحة التوصيل', variant: 'destructive' });
      return { success: false, error: (err instanceof Error ? err.message : String(err)) };
    }
  };

  // Calculate delivery price based on order value and province
  const getDeliveryPrice = (province: string, orderValue?: number) =>
    deliveryFee(province, orderValue, deliveryPrices, deliveryTiers);

  useEffect(() => {
    fetchDeliveryPrices();
  }, []);

  return { 
    deliveryPrices, 
    deliveryTiers,
    loading, 
    error, 
    refetch: fetchDeliveryPrices, 
    updateDeliveryPrice,
    setProvinceException,
    removeProvinceException,
    addDeliveryTier,
    deleteDeliveryTier,
    getDeliveryPrice,
  };
};
