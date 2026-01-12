import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';
import { useLanguage, Language } from '@/context/LanguageContext';

export interface Category {
  id: string;
  name: string;
  nameKu?: string | null;
  nameEn?: string | null;
  icon: string | null;
  sortOrder: number;
}

const mapDbCategoryToCategory = (dbCategory: any): Category => ({
  id: dbCategory.id,
  name: dbCategory.name,
  nameKu: dbCategory.name_ku,
  nameEn: dbCategory.name_en,
  icon: dbCategory.icon,
  sortOrder: dbCategory.sort_order || 0,
});

// Cache for category translations
const categoryTranslationCache = new Map<string, string>();

export const useCategories = () => {
  const { toast } = useToast();
  const { language } = useLanguage();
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
    } catch (err: any) {
      console.error('Error fetching categories:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Get translated category name
  const getTranslatedName = (category: Category): string => {
    if (language === 'ar') return category.name;
    
    // Check database translations first
    if (language === 'ku' && category.nameKu) return category.nameKu;
    if (language === 'en' && category.nameEn) return category.nameEn;
    
    // Check cache
    const cacheKey = `${category.id}-${language}`;
    if (categoryTranslationCache.has(cacheKey)) {
      return categoryTranslationCache.get(cacheKey)!;
    }
    
    return category.name;
  };

  // Translate categories that don't have translations in DB
  const translateMissingCategories = async () => {
    if (language === 'ar') return;
    
    const needsTranslation = categories.filter(cat => {
      const cacheKey = `${cat.id}-${language}`;
      if (language === 'ku' && !cat.nameKu && !categoryTranslationCache.has(cacheKey)) return true;
      if (language === 'en' && !cat.nameEn && !categoryTranslationCache.has(cacheKey)) return true;
      return false;
    });

    if (needsTranslation.length === 0) return;

    // Translate in parallel
    await Promise.all(
      needsTranslation.map(async (cat) => {
        try {
          const { data } = await supabase.functions.invoke('translate-text', {
            body: { text: cat.name, targetLanguage: language }
          });
          
          const cacheKey = `${cat.id}-${language}`;
          if (data?.translatedText) {
            categoryTranslationCache.set(cacheKey, data.translatedText);
          }
        } catch (err) {
          console.error('Category translation error:', err);
        }
      })
    );

    // Force re-render by updating state
    setCategories([...categories]);
  };

  useEffect(() => {
    if (categories.length > 0 && language !== 'ar') {
      translateMissingCategories();
    }
  }, [categories.length, language]);

  // Return categories with translated names
  const translatedCategories = categories.map(cat => ({
    ...cat,
    name: getTranslatedName(cat),
    originalName: cat.name, // Keep original for filtering
  }));

  return { 
    categories: translatedCategories, 
    loading, 
    error, 
    refetch: fetchCategories 
  };
};
