import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';
import { useToast } from './use-toast';

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
}

// Convert database row to Banner type
const mapDbBannerToBanner = (dbBanner: Tables<'banners'>): Banner => ({
  id: dbBanner.id,
  title: dbBanner.title,
  subtitle: dbBanner.subtitle,
  imageUrl: dbBanner.image_url,
  linkUrl: dbBanner.link_url,
  isActive: dbBanner.is_active,
  sortOrder: dbBanner.sort_order,
  createdAt: new Date(dbBanner.created_at),
});

export const useBanners = () => {
  const { toast } = useToast();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('banners')
        .select('*')
        .order('sort_order', { ascending: true });

      if (fetchError) throw fetchError;

      setBanners((data || []).map(mapDbBannerToBanner));
      setError(null);
    } catch (err) {
      console.error('Error fetching banners:', err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const addBanner = async (banner: Omit<Banner, 'id' | 'createdAt' | 'sortOrder'>) => {
    try {
      const { data, error: insertError } = await supabase
        .from('banners')
        .insert({
          title: banner.title,
          subtitle: banner.subtitle || null,
          image_url: banner.imageUrl,
          link_url: banner.linkUrl || null,
          is_active: banner.isActive,
          sort_order: banners.length,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      const newBanner = mapDbBannerToBanner(data);
      setBanners(prev => [...prev, newBanner]);
      return { success: true, banner: newBanner };
    } catch (err) {
      console.error('Error adding banner:', err);
      toast({ title: 'خطأ', description: 'فشل في إضافة الإعلان', variant: 'destructive' });
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  };

  const updateBanner = async (id: string, updates: Partial<Banner>) => {
    try {
      const updateData: TablesUpdate<'banners'> = {};
      if (updates.title !== undefined) updateData.title = updates.title;
      if (updates.subtitle !== undefined) updateData.subtitle = updates.subtitle;
      if (updates.imageUrl !== undefined) updateData.image_url = updates.imageUrl;
      if (updates.linkUrl !== undefined) updateData.link_url = updates.linkUrl;
      if (updates.isActive !== undefined) updateData.is_active = updates.isActive;
      if (updates.sortOrder !== undefined) updateData.sort_order = updates.sortOrder;

      const { error: updateError } = await supabase
        .from('banners')
        .update(updateData)
        .eq('id', id);

      if (updateError) throw updateError;

      setBanners(prev => prev.map(b => 
        b.id === id ? { ...b, ...updates } : b
      ));
      return { success: true };
    } catch (err) {
      console.error('Error updating banner:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث الإعلان', variant: 'destructive' });
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  };

  const deleteBanner = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('banners')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      setBanners(prev => prev.filter(b => b.id !== id));
      return { success: true };
    } catch (err) {
      console.error('Error deleting banner:', err);
      toast({ title: 'خطأ', description: 'فشل في حذف الإعلان', variant: 'destructive' });
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  return { 
    banners, 
    loading, 
    error, 
    refetch: fetchBanners, 
    addBanner, 
    updateBanner, 
    deleteBanner 
  };
};
