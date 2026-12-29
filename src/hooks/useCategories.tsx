import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useToast } from './use-toast';

export interface Category {
  id: string;
  name: string;
  nameKu?: string | null;
  nameEn?: string | null;
  icon: string | null;
  sortOrder: number;
}

const mapDbCategoryToCategory = (dbCategory: Tables<'categories'>): Category => ({
  id: dbCategory.id,
  name: dbCategory.name,
  nameKu: dbCategory.name_ku,
  nameEn: dbCategory.name_en,
  icon: dbCategory.icon,
  sortOrder: dbCategory.sort_order || 0,
});

export const useCategories = () => {
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (fetchError) throw fetchError;

      setCategories((data || []).map(mapDbCategoryToCategory));
      setError(null);
    } catch (err) {
      console.error('Error fetching categories:', err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  return { 
    categories, 
    loading, 
    error, 
    refetch: fetchCategories 
  };
};
