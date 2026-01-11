import { useState, useRef } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useImageUpload } from '@/hooks/useImageUpload';

interface VariantImageUploaderProps {
  imageUrl: string;
  onImageChange: (url: string) => void;
}

const VariantImageUploader = ({ imageUrl, onImageChange }: VariantImageUploaderProps) => {
  const { toast } = useToast();
  const { uploadImage, uploading } = useImageUpload();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'خطأ',
        description: 'يرجى اختيار صورة فقط',
        variant: 'destructive',
      });
      return;
    }

    const uploadedUrl = await uploadImage(file, 'variants');
    
    if (uploadedUrl) {
      onImageChange(uploadedUrl);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemove = () => {
    onImageChange('');
  };

  return (
    <div className="relative">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={uploading}
      />

      {imageUrl ? (
        <div className="relative w-16 h-16 group">
          <img
            src={imageUrl}
            alt="Variant"
            className="w-full h-full object-cover border border-border"
            style={{ borderRadius: '10px' }}
          />
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="absolute -top-1 -right-1 h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleRemove}
          >
            <X size={10} />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-16 h-16 p-0 border-dashed flex flex-col items-center justify-center gap-0.5"
          style={{ borderRadius: '10px' }}
        >
          {uploading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <>
              <Upload size={14} />
              <span className="text-[9px]">صورة</span>
            </>
          )}
        </Button>
      )}
    </div>
  );
};

export default VariantImageUploader;
