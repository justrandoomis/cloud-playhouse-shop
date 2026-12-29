import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { categoryLabel } from '@/lib/categoryLabel';
import { Category } from './useCategories';
import { Language } from '@/context/LanguageContext';

// Global cache for category translations - can be cleared for fresh translations
export const categoryTranslationCache = new Map<string, string>();
const translatingCategories = new Set<string>();

// Function to clear cache (useful when language changes or for debugging)
export const clearCategoryTranslationCache = () => {
  categoryTranslationCache.clear();
};

export const useCategoryTranslation = (categories: Category[], language: Language) => {
  const [translatedMap, setTranslatedMap] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    const translateMissing = async () => {
      if (language === 'ar' || categories.length === 0) return;

      const needsTranslation = categories.filter(cat => {
        if (!cat.name || !cat.name.trim() || categoryLabel(cat.name, language) !== cat.name.trim()) return false;
        
        const cacheKey = `${cat.id}-${language}`;
        // Skip if already has DB translation
        if (language === 'ku' && cat.nameKu) return false;
        if (language === 'en' && cat.nameEn) return false;
        // Skip if cached or currently translating
        if (categoryTranslationCache.has(cacheKey)) return false;
        if (translatingCategories.has(cacheKey)) return false;
        return true;
      });

      if (needsTranslation.length === 0) {
        // Still update the map from cache
        const newMap = new Map<string, string>();
        categories.forEach(cat => {
          const cacheKey = `${cat.id}-${language}`;
          if (categoryTranslationCache.has(cacheKey)) {
            newMap.set(cat.id, categoryTranslationCache.get(cacheKey)!);
          }
        });
        if (newMap.size > 0) setTranslatedMap(newMap);
        return;
      }

      // Mark as translating
      needsTranslation.forEach(cat => {
        translatingCategories.add(`${cat.id}-${language}`);
      });

      try {
        await Promise.all(
          needsTranslation.map(async (cat) => {
            const cacheKey = `${cat.id}-${language}`;
            try {
              console.log(`Translating category "${cat.name}" to ${language}`);
              const { data, error } = await supabase.functions.invoke('translate-text', {
                body: { text: cat.name, targetLanguage: language }
              });
              
              if (error) {
                console.error('Category translation error:', error);
                return;
              }
              
              if (data?.translatedText) {
                categoryTranslationCache.set(cacheKey, data.translatedText);
                console.log(`Translated "${cat.name}" to "${data.translatedText}"`);
              }
            } catch (err) {
              console.error('Category translation error:', err);
            } finally {
              translatingCategories.delete(cacheKey);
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
      } catch (err) {
        console.error('Translation batch error:', err);
      }
    };

    translateMissing();
  }, [categories, language]);

  // Get translated name for a category
  const getTranslatedName = useCallback((category: Category): string => {
    if (language === 'ar') return category.name;
    if (language === 'ku' && category.nameKu) return category.nameKu;
    if (language === 'en' && category.nameEn) return category.nameEn;
    
    // Check cache
    const cacheKey = `${category.id}-${language}`;
    const cached = categoryTranslationCache.get(cacheKey);
    if (cached) return cached;
    
    // Check state map
    const fromMap = translatedMap.get(category.id);
    if (fromMap) return fromMap;
    
    return categoryLabel(category.name, language);
  }, [language, translatedMap]);

  return { getTranslatedName, translatedMap };
};
