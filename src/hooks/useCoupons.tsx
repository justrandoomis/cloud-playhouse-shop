import { useState, useEffect } from 'react';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export interface Coupon {
  id: string;
  code: string;
  discount: number;
  type: 'percentage' | 'fixed';
  minOrder?: number;
  maxUses?: number;
  usedCount: number;
  expiresAt?: Date;
  isActive: boolean;
  createdAt: Date;
}

// Convert database row to Coupon type
const mapDbCouponToCoupon = (dbCoupon: Tables<'coupons'>): Coupon => ({
  id: dbCoupon.id,
  code: dbCoupon.code,
  discount: Number(dbCoupon.discount),
  type: dbCoupon.type as 'percentage' | 'fixed',
  minOrder: dbCoupon.min_order ? Number(dbCoupon.min_order) : undefined,
  maxUses: dbCoupon.max_uses || undefined,
  usedCount: dbCoupon.used_count,
  expiresAt: dbCoupon.expires_at ? new Date(dbCoupon.expires_at) : undefined,
  isActive: dbCoupon.is_active,
  createdAt: new Date(dbCoupon.created_at),
});

export const useCoupons = () => {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setCoupons((data || []).map(mapDbCouponToCoupon));
      setError(null);
    } catch (err) {
      console.error('Error fetching coupons:', err);
      setError((err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  };

  const addCoupon = async (coupon: Omit<Coupon, 'id' | 'createdAt' | 'usedCount'>) => {
    try {
      const { data, error: insertError } = await supabase
        .from('coupons')
        .insert({
          code: coupon.code.toUpperCase(),
          discount: coupon.discount,
          type: coupon.type,
          min_order: coupon.minOrder || null,
          max_uses: coupon.maxUses || null,
          expires_at: coupon.expiresAt?.toISOString() || null,
          is_active: coupon.isActive,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      const newCoupon = mapDbCouponToCoupon(data);
      setCoupons(prev => [newCoupon, ...prev]);
      return { success: true, coupon: newCoupon };
    } catch (err) {
      console.error('Error adding coupon:', err);
      toast({ title: 'خطأ', description: 'فشل في إضافة الكوبون', variant: 'destructive' });
      return { success: false, error: (err instanceof Error ? err.message : String(err)) };
    }
  };

  const updateCoupon = async (id: string, updates: Partial<Coupon>) => {
    try {
      const updateData: TablesUpdate<'coupons'> = {};
      if (updates.code !== undefined) updateData.code = updates.code.toUpperCase();
      if (updates.discount !== undefined) updateData.discount = updates.discount;
      if (updates.type !== undefined) updateData.type = updates.type;
      if (updates.minOrder !== undefined) updateData.min_order = updates.minOrder;
      if (updates.maxUses !== undefined) updateData.max_uses = updates.maxUses;
      if (updates.expiresAt !== undefined) updateData.expires_at = updates.expiresAt?.toISOString();
      if (updates.isActive !== undefined) updateData.is_active = updates.isActive;

      const { error: updateError } = await supabase
        .from('coupons')
        .update(updateData)
        .eq('id', id);

      if (updateError) throw updateError;

      setCoupons(prev => prev.map(c => 
        c.id === id ? { ...c, ...updates } : c
      ));
      return { success: true };
    } catch (err) {
      console.error('Error updating coupon:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث الكوبون', variant: 'destructive' });
      return { success: false, error: (err instanceof Error ? err.message : String(err)) };
    }
  };

  const deleteCoupon = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('coupons')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      setCoupons(prev => prev.filter(c => c.id !== id));
      return { success: true };
    } catch (err) {
      console.error('Error deleting coupon:', err);
      toast({ title: 'خطأ', description: 'فشل في حذف الكوبون', variant: 'destructive' });
      return { success: false, error: (err instanceof Error ? err.message : String(err)) };
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  return { 
    coupons, 
    loading, 
    error, 
    refetch: fetchCoupons, 
    addCoupon, 
    updateCoupon, 
    deleteCoupon 
  };
};
