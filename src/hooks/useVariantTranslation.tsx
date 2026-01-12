import { useCallback, useState, useEffect, useRef } from 'react';
import { ProductVariant } from '@/types';
import { Language } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

// Cache for variant translations - can be cleared for fresh translations
export const variantTranslationCache: Record<string, Record<string, string>> = {};

// Function to clear cache
export const clearVariantTranslationCache = () => {
  Object.keys(variantTranslationCache).forEach(key => delete variantTranslationCache[key]);
};

export const useVariantTranslation = (language: Language) => {
  const [translatedVariants, setTranslatedVariants] = useState<Record<string, string>>({});
  const translatingVariants = useRef<Set<string>>(new Set());

  const translateVariant = useCallback(async (variant: ProductVariant) => {
    // Skip if already has translation or no name
    if (language === 'ar') return;
    if (!variant.name || !variant.name.trim()) return;
    if (language === 'ku' && variant.nameKu) return;
    if (language === 'en' && variant.nameEn) return;

    const cacheKey = `${variant.id}_${language}`;
    
    // Check cache
    if (variantTranslationCache[cacheKey]) {
      setTranslatedVariants(prev => ({ ...prev, [variant.id]: variantTranslationCache[cacheKey].name }));
      return;
    }

    // Skip if already translating
    if (translatingVariants.current.has(cacheKey)) return;
    translatingVariants.current.add(cacheKey);

    try {
      const targetLang = language === 'ku' ? 'Kurdish' : 'English';
      const { data, error } = await supabase.functions.invoke('translate-text', {
        body: { text: variant.name, targetLanguage: targetLang }
      });

      if (!error && data?.translatedText) {
        variantTranslationCache[cacheKey] = { name: data.translatedText };
        setTranslatedVariants(prev => ({ ...prev, [variant.id]: data.translatedText }));
      }
    } catch (err) {
      console.error('Error translating variant:', err);
    } finally {
      translatingVariants.current.delete(cacheKey);
    }
  }, [language]);

  const getTranslatedVariantName = useCallback((variant: ProductVariant): string => {
    if (language === 'ar') return variant.name;
    if (language === 'ku' && variant.nameKu) return variant.nameKu;
    if (language === 'en' && variant.nameEn) return variant.nameEn;
    
    // Check dynamic translations
    if (translatedVariants[variant.id]) {
      return translatedVariants[variant.id];
    }
    
    // Trigger translation
    translateVariant(variant);
    
    return variant.name;
  }, [language, translatedVariants, translateVariant]);

  return { getTranslatedVariantName };
};
