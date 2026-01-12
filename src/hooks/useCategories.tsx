import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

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

  return { 
    categories, 
    loading, 
    error, 
    refetch: fetchCategories 
  };
};

// Separate hook for translated categories - use this in components that need translation
export const useTranslatedCategories = (language: 'ar' | 'ku' | 'en') => {
  const { categories, loading, error, refetch } = useCategories();
  const [translatedMap, setTranslatedMap] = useState<Map<string, string>>(new Map());
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    const translateMissing = async () => {
      if (language === 'ar' || categories.length === 0) return;

      const needsTranslation = categories.filter(cat => {
        const cacheKey = `${cat.id}-${language}`;
        if (language === 'ku' && !cat.nameKu && !categoryTranslationCache.has(cacheKey)) return true;
        if (language === 'en' && !cat.nameEn && !categoryTranslationCache.has(cacheKey)) return true;
        return false;
      });

      if (needsTranslation.length === 0) return;

      setIsTranslating(true);
      try {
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

        // Update translated map to trigger re-render
        const newMap = new Map<string, string>();
        categories.forEach(cat => {
          const cacheKey = `${cat.id}-${language}`;
          if (categoryTranslationCache.has(cacheKey)) {
            newMap.set(cat.id, categoryTranslationCache.get(cacheKey)!);
          }
        });
        setTranslatedMap(newMap);
      } finally {
        setIsTranslating(false);
      }
    };

    translateMissing();
  }, [categories, language]);

  // Get translated name for a category
  const getTranslatedName = (category: Category): string => {
    if (language === 'ar') return category.name;
    if (language === 'ku' && category.nameKu) return category.nameKu;
    if (language === 'en' && category.nameEn) return category.nameEn;
    
    const cacheKey = `${category.id}-${language}`;
    if (categoryTranslationCache.has(cacheKey)) {
      return categoryTranslationCache.get(cacheKey)!;
    }
    
    return category.name;
  };

  // Categories with translated names
  const translatedCategories = useMemo(() => 
    categories.map(cat => ({
      ...cat,
      displayName: getTranslatedName(cat),
      originalName: cat.name,
    })),
    [categories, language, translatedMap]
  );

  return { 
    categories: translatedCategories, 
    loading: loading || isTranslating, 
    error, 
    refetch 
  };
};
