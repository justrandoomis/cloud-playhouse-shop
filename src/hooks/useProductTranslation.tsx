import { useState, useEffect, useRef } from 'react';
import { Product } from '@/types';
import { Language } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

// Cache for translations to avoid repeated API calls - can be cleared for fresh translations
export const translationCache = new Map<string, { name: string; description: string }>();
// Track which products are currently being translated
const translatingProducts = new Set<string>();

// Function to clear cache (useful when language changes or for debugging)
export const clearProductTranslationCache = () => {
  translationCache.clear();
};

export const useProductTranslation = (product: Product, language: Language) => {
  const [translatedName, setTranslatedName] = useState(product.name);
  const [translatedDescription, setTranslatedDescription] = useState(product.description || '');
  const [isTranslating, setIsTranslating] = useState(false);
  const productKey = `${product.id}-${language}`;

  useEffect(() => {
    const translateContent = async () => {
      // If Arabic, use original content
      if (language === 'ar') {
        setTranslatedName(product.name);
        setTranslatedDescription(product.description || '');
        return;
      }

      // Skip if product has no name
      if (!product.name || !product.name.trim()) {
        setTranslatedName(product.name || '');
        setTranslatedDescription(product.description || '');
        return;
      }

      // Check if translation exists in database
      const dbName = language === 'ku' ? product.nameKu : product.nameEn;
      const dbDescription = language === 'ku' ? product.descriptionKu : product.descriptionEn;

      if (dbName && dbName.trim()) {
        setTranslatedName(dbName);
        setTranslatedDescription(dbDescription || product.description || '');
        return;
      }

      // Check cache
      const cached = translationCache.get(productKey);
      if (cached) {
        setTranslatedName(cached.name);
        setTranslatedDescription(cached.description);
        return;
      }

      // Prevent multiple simultaneous translations for same product
      if (translatingProducts.has(productKey)) return;
      translatingProducts.add(productKey);

      // Translate via edge function
      setIsTranslating(true);
      console.log(`Translating product "${product.name}" to ${language}...`);
      
      try {
        const [nameResult, descResult] = await Promise.all([
          supabase.functions.invoke('translate-text', {
            body: { text: product.name, targetLanguage: language }
          }),
          product.description && product.description.trim() ? supabase.functions.invoke('translate-text', {
            body: { text: product.description, targetLanguage: language }
          }) : Promise.resolve({ data: { translatedText: '' } })
        ]);

        console.log('Translation result:', { nameResult, descResult });

        if (nameResult.error) {
          console.error('Name translation error:', nameResult.error);
        }

        const newName = nameResult.data?.translatedText || product.name;
        const newDescription = descResult.data?.translatedText || product.description || '';

        // Cache the result
        translationCache.set(productKey, { name: newName, description: newDescription });

        setTranslatedName(newName);
        setTranslatedDescription(newDescription);
      } catch (error) {
        console.error('Translation error:', error);
        setTranslatedName(product.name);
        setTranslatedDescription(product.description || '');
      } finally {
        setIsTranslating(false);
        translatingProducts.delete(productKey);
      }
    };

    translateContent();
  }, [product.id, product.name, product.description, product.nameKu, product.nameEn, product.descriptionKu, product.descriptionEn, language, productKey]);

  return { translatedName, translatedDescription, isTranslating };
};

// Hook for batch translation of multiple products
export const useBatchProductTranslation = (products: Product[], language: Language) => {
  const [translatedProducts, setTranslatedProducts] = useState<Map<string, { name: string; description: string }>>(new Map());
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    const translateAll = async () => {
      if (language === 'ar') {
        const map = new Map<string, { name: string; description: string }>();
        products.forEach(p => map.set(p.id, { name: p.name, description: p.description || '' }));
        setTranslatedProducts(map);
        return;
      }

      const needsTranslation: Product[] = [];
      const map = new Map<string, { name: string; description: string }>();

      for (const product of products) {
        const dbName = language === 'ku' ? product.nameKu : product.nameEn;
        const dbDescription = language === 'ku' ? product.descriptionKu : product.descriptionEn;

        if (dbName && dbName.trim()) {
          map.set(product.id, { name: dbName, description: dbDescription || product.description || '' });
        } else {
          const cacheKey = `${product.id}-${language}`;
          const cached = translationCache.get(cacheKey);
          if (cached) {
            map.set(product.id, cached);
          } else {
            needsTranslation.push(product);
          }
        }
      }

      setTranslatedProducts(new Map(map));

      if (needsTranslation.length === 0) return;

      setIsTranslating(true);
      try {
        // Translate in batches of 5 to avoid rate limits
        const batchSize = 5;
        for (let i = 0; i < needsTranslation.length; i += batchSize) {
          const batch = needsTranslation.slice(i, i + batchSize);
          
          const results = await Promise.all(
            batch.filter(p => p.name && p.name.trim()).map(async (product) => {
              const [nameResult, descResult] = await Promise.all([
                supabase.functions.invoke('translate-text', {
                  body: { text: product.name, targetLanguage: language }
                }),
                product.description && product.description.trim() ? supabase.functions.invoke('translate-text', {
                  body: { text: product.description, targetLanguage: language }
                }) : Promise.resolve({ data: { translatedText: '' } })
              ]);

              return {
                id: product.id,
                name: nameResult.data?.translatedText || product.name,
                description: descResult.data?.translatedText || product.description || ''
              };
            })
          );

          results.forEach(result => {
            const cacheKey = `${result.id}-${language}`;
            translationCache.set(cacheKey, { name: result.name, description: result.description });
            map.set(result.id, { name: result.name, description: result.description });
          });

          setTranslatedProducts(new Map(map));
        }
      } catch (error) {
        console.error('Batch translation error:', error);
      } finally {
        setIsTranslating(false);
      }
    };

    translateAll();
  }, [products, language]);

  const getTranslation = (productId: string) => {
    return translatedProducts.get(productId);
  };

  return { translatedProducts, getTranslation, isTranslating };
};
