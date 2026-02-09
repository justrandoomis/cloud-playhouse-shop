import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export const useImageUpload = () => {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const uploadImage = async (file: File, folder = 'products'): Promise<string | null> => {
    try {
      setUploading(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

      const { data, error: uploadError } = await supabase.storage
        .from('images')
        .upload(fileName, file, {
          cacheControl: '31536000', // 1 year cache
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('images')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (err: any) {
      console.error('Error uploading image:', err);
      toast({ 
        title: 'خطأ', 
        description: 'فشل في رفع الصورة', 
        variant: 'destructive' 
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const deleteImage = async (url: string): Promise<boolean> => {
    try {
      // Extract file path from URL
      const urlParts = url.split('/storage/v1/object/public/images/');
      if (urlParts.length < 2) return false;

      const filePath = urlParts[1];

      const { error: deleteError } = await supabase.storage
        .from('images')
        .remove([filePath]);

      if (deleteError) throw deleteError;

      return true;
    } catch (err: any) {
      console.error('Error deleting image:', err);
      return false;
    }
  };

  return {
    uploadImage,
    deleteImage,
    uploading,
  };
};
