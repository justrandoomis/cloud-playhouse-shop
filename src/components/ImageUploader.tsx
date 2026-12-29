import { useState, useRef } from 'react';
import { Upload, X, Star, GripVertical, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useImageUpload } from '@/hooks/useImageUpload';

export interface ProductImage {
  id: string;
  url: string;
  isMain: boolean;
}

interface ImageUploaderProps {
  images: ProductImage[];
  onImagesChange: (images: ProductImage[]) => void;
  maxImages?: number;
  folder?: string;
}

const ImageUploader = ({ images, onImagesChange, maxImages, folder = 'products' }: ImageUploaderProps) => {
  const { toast } = useToast();
  const { uploadImage, uploading } = useImageUpload();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (maxImages && images.length + files.length > maxImages) {
      toast({
        title: 'تنبيه',
        description: `الحد الأقصى ${maxImages} صور`,
        variant: 'destructive',
      });
      return;
    }

    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

    const added: ProductImage[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        toast({
          title: 'خطأ',
          description: 'يرجى اختيار صورة فقط',
          variant: 'destructive',
        });
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        toast({
          title: 'خطأ',
          description: 'حجم الصورة يجب أن يكون أقل من 5 ميجابايت',
          variant: 'destructive',
        });
        continue;
      }

      // Upload to Supabase Storage
      const imageUrl = await uploadImage(file, folder);
      
      if (imageUrl) {
        const newImage: ProductImage = {
          id: `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          url: imageUrl,
          isMain: images.length === 0 && added.length === 0,
        };
        added.push(newImage);
      }
    }

    if (added.length) onImagesChange([...images, ...added]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemove = (id: string) => {
    const newImages = images.filter((img) => img.id !== id);
    // If removed main, set first as main
    if (newImages.length > 0 && !newImages.some((img) => img.isMain)) {
      newImages[0] = { ...newImages[0], isMain: true };
    }
    onImagesChange(newImages);
  };

  const handleSetMain = (id: string) => {
    const newImages = images.map((img) => ({
      ...img,
      isMain: img.id === id,
    }));
    onImagesChange(newImages);
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newImages = [...images];
    const draggedItem = newImages[draggedIndex];
    newImages.splice(draggedIndex, 1);
    newImages.splice(index, 0, draggedItem);
    onImagesChange(newImages);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
        disabled={uploading}
      />

      {/* Images Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {images.map((image, index) => (
            <div
              key={image.id}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={`relative aspect-square group cursor-move ${
                draggedIndex === index ? 'opacity-50' : ''
              }`}
            >
              <img
                src={image.url}
                alt={`Product ${index + 1}`}
                className="w-full h-full object-cover border border-border"
                style={{ borderRadius: '12px' }}
              />
              
              {/* Main Badge */}
              {image.isMain && (
                <div 
                  className="absolute top-1 right-1 bg-primary text-primary-foreground text-[10px] px-1.5 py-0.5 flex items-center gap-0.5"
                  style={{ borderRadius: '8px' }}
                >
                  <Star size={10} fill="currentColor" />
                  رئيسية
                </div>
              )}

              {/* Actions */}
              <div className="absolute inset-0 bg-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1" style={{ borderRadius: '12px' }}>
                <GripVertical size={16} className="text-card absolute top-1 left-1" />
                
                {!image.isMain && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => handleSetMain(image.id)}
                    title="تعيين كرئيسية"
                  >
                    <Star size={14} />
                  </Button>
                )}
                
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleRemove(image.id)}
                  title="حذف"
                >
                  <X size={14} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Button - No limit by default */}
      <Button
        type="button"
        variant="outline"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading || (maxImages ? images.length >= maxImages : false)}
        className="w-full gap-2 h-20 border-dashed"
        style={{ borderRadius: '15px' }}
      >
        {uploading ? (
          <>
            <Loader2 size={20} className="animate-spin" />
            <span>جاري الرفع...</span>
          </>
        ) : (
          <>
            <Upload size={20} />
            <div className="text-center">
              <p>رفع صور</p>
              <p className="text-xs text-muted-foreground">
                {maxImages ? `${images.length}/${maxImages} صور` : `${images.length} صور`}
              </p>
            </div>
          </>
        )}
      </Button>
    </div>
  );
};

export default ImageUploader;
