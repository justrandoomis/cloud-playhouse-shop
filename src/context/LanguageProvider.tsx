import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { clearProductTranslationCache } from '@/hooks/useProductTranslation';
import { clearCategoryTranslationCache } from '@/hooks/useCategoryTranslation';
import { clearVariantTranslationCache } from '@/hooks/useVariantTranslation';
import { LanguageContext, type Language, translations } from '@/context/LanguageContext';

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('app_language');
      return saved === 'en' || saved === 'ku' ? saved : 'ar';
    } catch {
      return 'ar';
    }
  });

  // Wrap setLanguage to clear caches when language changes
  const setLanguage = useCallback((newLang: Language) => {
    if (newLang !== language) {
      // Clear all translation caches for fresh translations
      clearProductTranslationCache();
      clearCategoryTranslationCache();
      clearVariantTranslationCache();
    }
    setLanguageState(newLang);
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem('app_language', language);
    } catch {
      // Language changes still apply to this page.
    }
    document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: string): string => {
    return translations[key]?.[language] || key;
  };

  const dir = language === 'en' ? 'ltr' : 'rtl';

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dir }}>
      {children}
    </LanguageContext.Provider>
  );
};
