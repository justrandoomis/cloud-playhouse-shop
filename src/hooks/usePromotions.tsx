import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';
import { useToast } from './use-toast';

export interface Promotion {
  id: string;
  name: string;
  discountPercentage: number;
  scopeType: 'all' | 'category' | 'product';
  scopeValues: string[];
  ribbonText: string | null;
  ribbonColor: string;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
}

const mapDb = (d: Tables<'promotions'>): Promotion => ({
  id: d.id,
  name: d.name,
  discountPercentage: Number(d.discount_percentage),
  scopeType: d.scope_type as Promotion['scopeType'],
  scopeValues: d.scope_values || [],
  ribbonText: d.ribbon_text,
  ribbonColor: d.ribbon_color || '#ef4444',
  isActive: d.is_active,
  startsAt: d.starts_at,
  endsAt: d.ends_at,
  createdAt: d.created_at,
});

export const usePromotions = () => {
  const { toast } = useToast();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);

  const fetchPromotions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('promotions')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setFailed(false);
      setPromotions((data || []).map(mapDb));
    } catch (err) {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const addPromotion = async (promo: Omit<Promotion, 'id' | 'createdAt'>) => {
    try {
      const { data, error } = await supabase
        .from('promotions')
        .insert({
          name: promo.name,
          discount_percentage: promo.discountPercentage,
          scope_type: promo.scopeType,
          scope_values: promo.scopeValues,
          ribbon_text: promo.ribbonText,
          ribbon_color: promo.ribbonColor,
          is_active: promo.isActive,
          starts_at: promo.startsAt,
          ends_at: promo.endsAt,
        })
        .select()
        .single();
      if (error) throw error;
      setPromotions(prev => [mapDb(data), ...prev]);
      return { success: true };
    } catch (err) {
      toast({ title: 'خطأ', description: 'فشل في إضافة العرض', variant: 'destructive' });
      return { success: false };
    }
  };

  const updatePromotion = async (id: string, updates: Partial<Promotion>) => {
    try {
      const dbUpdates: TablesUpdate<'promotions'> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.discountPercentage !== undefined) dbUpdates.discount_percentage = updates.discountPercentage;
      if (updates.scopeType !== undefined) dbUpdates.scope_type = updates.scopeType;
      if (updates.scopeValues !== undefined) dbUpdates.scope_values = updates.scopeValues;
      if (updates.ribbonText !== undefined) dbUpdates.ribbon_text = updates.ribbonText;
      if (updates.ribbonColor !== undefined) dbUpdates.ribbon_color = updates.ribbonColor;
      if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
      if (updates.startsAt !== undefined) dbUpdates.starts_at = updates.startsAt;
      if (updates.endsAt !== undefined) dbUpdates.ends_at = updates.endsAt;

      const { error } = await supabase.from('promotions').update(dbUpdates).eq('id', id);
      if (error) throw error;
      setPromotions(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
      return { success: true };
    } catch (err) {
      toast({ title: 'خطأ', description: 'فشل في تحديث العرض', variant: 'destructive' });
      return { success: false };
    }
  };

  const deletePromotion = async (id: string) => {
    try {
      const { error } = await supabase.from('promotions').delete().eq('id', id);
      if (error) throw error;
      setPromotions(prev => prev.filter(p => p.id !== id));
      return { success: true };
    } catch (err) {
      toast({ title: 'خطأ', description: 'فشل في حذف العرض', variant: 'destructive' });
      return { success: false };
    }
  };

  // Check if a product is under promotion, returns the best promotion
  const getProductPromotion = (productId: string, categoryName: string): Promotion | null => {
    const now = Date.now();
    const activePromos = promotions.filter(p => p.isActive &&
      (!p.startsAt || Date.parse(p.startsAt) <= now) &&
      (!p.endsAt || Date.parse(p.endsAt) > now));
    for (const promo of activePromos) {
      if (promo.scopeType === 'all') return promo;
      if (promo.scopeType === 'category' && promo.scopeValues.includes(categoryName)) return promo;
      if (promo.scopeType === 'product' && promo.scopeValues.includes(productId)) return promo;
    }
    return null;
  };

  useEffect(() => {
    fetchPromotions();
  }, []);

  return { promotions, loading, failed, refetch: fetchPromotions, addPromotion, updatePromotion, deletePromotion, getProductPromotion };
};
