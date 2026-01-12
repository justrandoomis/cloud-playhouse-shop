import { useCallback } from 'react';
import { ProductVariant } from '@/types';
import { Language } from '@/context/LanguageContext';

export const useVariantTranslation = (language: Language) => {
  const getTranslatedVariantName = useCallback((variant: ProductVariant): string => {
    if (language === 'ar') return variant.name;
    if (language === 'ku' && variant.nameKu) return variant.nameKu;
    if (language === 'en' && variant.nameEn) return variant.nameEn;
    return variant.name;
  }, [language]);

  return { getTranslatedVariantName };
};
