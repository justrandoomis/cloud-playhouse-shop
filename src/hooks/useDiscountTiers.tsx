import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export interface DiscountTier {
  id: string;
  minOrderValue: number;
  discountPercentage: number;
  discountFixed: number;
  isActive: boolean;
}

export const useDiscountTiers = () => {
  const { toast } = useToast();
  const [discountTiers, setDiscountTiers] = useState<DiscountTier[]>([]);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);

  const fetchDiscountTiers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('discount_tiers')
        .select('*')
        .order('min_order_value', { ascending: true });

      if (error) throw error;

      setFailed(false);
      setDiscountTiers((data || []).map((d) => ({
        id: d.id,
        minOrderValue: Number(d.min_order_value),
        discountPercentage: Number(d.discount_percentage),
        discountFixed: Number(d.discount_fixed),
        isActive: d.is_active,
      })));
    } catch (err) {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const addDiscountTier = async (minOrderValue: number, discountPercentage: number, discountFixed: number) => {
    try {
      const { data, error } = await supabase
        .from('discount_tiers')
        .insert({ min_order_value: minOrderValue, discount_percentage: discountPercentage, discount_fixed: discountFixed })
        .select()
        .single();
      if (error) throw error;
      const newTier: DiscountTier = {
        id: data.id,
        minOrderValue: Number(data.min_order_value),
        discountPercentage: Number(data.discount_percentage),
        discountFixed: Number(data.discount_fixed),
        isActive: data.is_active,
      };
      setDiscountTiers(prev => [...prev, newTier].sort((a, b) => a.minOrderValue - b.minOrderValue));
      return { success: true };
    } catch (err) {
      toast({ title: 'خطأ', description: 'فشل في إضافة شريحة الخصم', variant: 'destructive' });
      return { success: false };
    }
  };

  const deleteDiscountTier = async (id: string) => {
    try {
      const { error } = await supabase.from('discount_tiers').delete().eq('id', id);
      if (error) throw error;
      setDiscountTiers(prev => prev.filter(t => t.id !== id));
      return { success: true };
    } catch (err) {
      toast({ title: 'خطأ', description: 'فشل في حذف شريحة الخصم', variant: 'destructive' });
      return { success: false };
    }
  };

  const getAutoDiscount = (orderValue: number): { percentage: number; fixed: number } => {
    if (discountTiers.length === 0) return { percentage: 0, fixed: 0 };
    let applicable = { percentage: 0, fixed: 0 };
    for (const tier of discountTiers) {
      if (orderValue >= tier.minOrderValue && tier.isActive) {
        applicable = { percentage: tier.discountPercentage, fixed: tier.discountFixed };
      }
    }
    return applicable;
  };

  const calculateAutoDiscount = (orderValue: number): number => {
    const { percentage, fixed } = getAutoDiscount(orderValue);
    return Math.round(orderValue * (percentage / 100)) + fixed;
  };

  useEffect(() => {
    fetchDiscountTiers();
  }, []);

  return {
    discountTiers,
    loading,
    failed,
    refetch: fetchDiscountTiers,
    addDiscountTier,
    deleteDiscountTier,
    getAutoDiscount,
    calculateAutoDiscount,
  };
};
