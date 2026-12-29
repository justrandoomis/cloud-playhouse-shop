import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Bundle } from '@/types';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';
import { useToast } from './use-toast';

const mapRow = (r: Tables<'bundles'>): Bundle => ({
  id: r.id,
  title: r.title,
  imageUrl: r.image_url,
  bundlePrice: Number(r.bundle_price),
  productIds: (r.product_ids as string[]) || [],
  sortOrder: r.sort_order || 0,
  isActive: r.is_active,
});

export const useBundles = (adminMode = false, enabled = true) => {
  const { toast } = useToast();
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);

  const fetch = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    let query = supabase.from('bundles').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: false });
    if (!adminMode) query = query.eq('is_active', true);
    const { data, error } = await query;
    setFailed(!!error);
    if (!error) {
      setBundles((data || []).map(mapRow));
    }
    setLoading(false);
  }, [adminMode, enabled]);

  useEffect(() => { fetch(); }, [fetch]);

  const createBundle = async (b: Omit<Bundle, 'id'>) => {
    const { error } = await supabase.from('bundles').insert({
      title: b.title,
      image_url: b.imageUrl,
      bundle_price: b.bundlePrice,
      product_ids: b.productIds,
      sort_order: b.sortOrder,
      is_active: b.isActive,
    });
    if (error) { toast({ title: 'خطأ', description: error.message, variant: 'destructive' }); return false; }
    toast({ title: 'تم إضافة البندل' });
    await fetch();
    return true;
  };

  const updateBundle = async (id: string, b: Partial<Bundle>) => {
    const payload: TablesUpdate<'bundles'> = {};
    if (b.title !== undefined) payload.title = b.title;
    if (b.imageUrl !== undefined) payload.image_url = b.imageUrl;
    if (b.bundlePrice !== undefined) payload.bundle_price = b.bundlePrice;
    if (b.productIds !== undefined) payload.product_ids = b.productIds;
    if (b.sortOrder !== undefined) payload.sort_order = b.sortOrder;
    if (b.isActive !== undefined) payload.is_active = b.isActive;
    const { error } = await supabase.from('bundles').update(payload).eq('id', id);
    if (error) { toast({ title: 'خطأ', description: error.message, variant: 'destructive' }); return false; }
    toast({ title: 'تم التحديث' });
    await fetch();
    return true;
  };

  const deleteBundle = async (id: string) => {
    const { error } = await supabase.from('bundles').delete().eq('id', id);
    if (error) { toast({ title: 'خطأ', description: error.message, variant: 'destructive' }); return false; }
    toast({ title: 'تم الحذف' });
    await fetch();
    return true;
  };

  return { bundles, loading: enabled && loading, failed: enabled && failed, refetch: fetch, createBundle, updateBundle, deleteBundle };
};
