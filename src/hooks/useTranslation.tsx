import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export const useTranslation = () => {
  const { toast } = useToast();
  const [translating, setTranslating] = useState(false);

  const translateText = async (text: string, targetLanguage: 'ku' | 'en'): Promise<string | null> => {
    if (!text || !text.trim()) return text;
    
    try {
      setTranslating(true);
      
      const { data, error } = await supabase.functions.invoke<{ translatedText?: string }>('translate-text', {
        body: { text, targetLanguage }
      });

      if (error) throw error;

      return data?.translatedText || text;
    } catch (err) {
      console.error('Translation error:', err);
      toast({
        title: 'خطأ في الترجمة',
        description: 'فشل في ترجمة النص',
        variant: 'destructive',
      });
      return null;
    } finally {
      setTranslating(false);
    }
  };

  const translateProductFields = async (
    name: string,
    description: string
  ): Promise<{ nameKu: string; nameEn: string; descriptionKu: string; descriptionEn: string } | null> => {
    try {
      setTranslating(true);
      
      // Translate to Kurdish and English in parallel
      const [nameKu, nameEn, descriptionKu, descriptionEn] = await Promise.all([
        translateText(name, 'ku'),
        translateText(name, 'en'),
        translateText(description, 'ku'),
        translateText(description, 'en'),
      ]);

      return {
        nameKu: nameKu || name,
        nameEn: nameEn || name,
        descriptionKu: descriptionKu || description,
        descriptionEn: descriptionEn || description,
      };
    } catch (err) {
      console.error('Translation error:', err);
      return null;
    } finally {
      setTranslating(false);
    }
  };

  return {
    translateText,
    translateProductFields,
    translating,
  };
};
