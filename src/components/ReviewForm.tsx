import { useState, useRef } from 'react';
import { Star, Camera, Video, Loader2, X, Gift, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useSubmitReview } from '@/hooks/useReviews';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ReviewFormProps {
  productId: string;
  orderId: string;
  userId: string;
  productName: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const ReviewForm = ({ productId, orderId, userId, productName, onSuccess, onCancel }: ReviewFormProps) => {
  const { submitReview, submitting } = useSubmitReview();
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const newImages: string[] = [];

    for (const file of Array.from(files)) {
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: 'حجم الصورة كبير', description: 'الحد الأقصى 5 ميجابايت', variant: 'destructive' });
        continue;
      }

      const fileName = `reviews/${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${file.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('images').upload(fileName, file);
      
      if (!error) {
        const { data: urlData } = supabase.storage.from('images').getPublicUrl(fileName);
        newImages.push(urlData.publicUrl);
      }
    }

    setImages(prev => [...prev, ...newImages]);
    setUploading(false);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      toast({ title: 'حجم الفيديو كبير', description: 'الحد الأقصى 50 ميجابايت', variant: 'destructive' });
      return;
    }

    setUploading(true);
    const fileName = `reviews/${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${file.name.split('.').pop()}`;
    const { error } = await supabase.storage.from('videos').upload(fileName, file);

    if (!error) {
      const { data: urlData } = supabase.storage.from('videos').getPublicUrl(fileName);
      setVideoUrl(urlData.publicUrl);
    }

    setUploading(false);
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({ title: 'يرجى اختيار تقييم', variant: 'destructive' });
      return;
    }
    if (!content.trim()) {
      toast({ title: 'يرجى كتابة تعليق', variant: 'destructive' });
      return;
    }

    const success = await submitReview({
      user_id: userId,
      product_id: productId,
      order_id: orderId,
      rating,
      content: content.trim(),
      images,
      video_url: videoUrl,
    });

    if (success) onSuccess();
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h3 className="text-lg font-bold text-foreground mb-1">قيّم تجربتك</h3>
        <p className="text-sm text-muted-foreground">شاركنا رأيك عن {productName}</p>
      </div>

      {/* Star Rating */}
      <div className="flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            onMouseEnter={() => setHoveredRating(star)}
            onMouseLeave={() => setHoveredRating(0)}
            className="transition-transform hover:scale-125"
          >
            <Star
              size={36}
              className={`transition-colors ${
                star <= (hoveredRating || rating)
                  ? 'text-warning fill-warning'
                  : 'text-border'
              }`}
            />
          </button>
        ))}
      </div>

      {/* Text Content */}
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="اكتب تجربتك مع المنتج..."
        className="min-h-[100px] resize-none rounded-2xl"
        maxLength={1000}
      />

      {/* Reward Hints */}
      <div className="bg-gradient-to-r from-warning/10 to-success/10 border border-warning/20 rounded-2xl p-3 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Gift size={18} className="text-warning" />
          اربح هدايا مع تقييمك!
        </div>
        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Camera size={14} className="text-primary" />
            أضف صور → خصم على طلبك القادم
          </span>
          <span className="flex items-center gap-1.5">
            <Video size={14} className="text-success" />
            أضف فيديو → هدية أكبر! 🎁
          </span>
        </div>
      </div>

      {/* Upload Buttons */}
      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          className="flex-1 gap-2 rounded-xl h-11"
          onClick={() => imageInputRef.current?.click()}
          disabled={uploading}
        >
          <Camera size={18} />
          صور ({images.length})
        </Button>
        <Button
          type="button"
          variant="outline"
          className={`flex-1 gap-2 rounded-xl h-11 ${videoUrl ? 'border-success text-success' : ''}`}
          onClick={() => videoInputRef.current?.click()}
          disabled={uploading || !!videoUrl}
        >
          <Video size={18} />
          {videoUrl ? 'تم الرفع ✓' : 'فيديو'}
        </Button>
      </div>

      <input ref={imageInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />
      <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} />

      {/* Preview Images */}
      {images.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {images.map((img, i) => (
            <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-border">
              <img src={img} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="absolute top-0 right-0 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center text-xs"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Video Preview */}
      {videoUrl && (
        <div className="relative rounded-xl overflow-hidden border border-success/30">
          <video src={videoUrl} className="w-full h-32 object-cover" />
          <button
            type="button"
            onClick={() => setVideoUrl(null)}
            className="absolute top-2 right-2 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {uploading && (
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
          جاري الرفع...
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          className="flex-1 rounded-xl"
          onClick={onCancel}
          disabled={submitting}
        >
          إلغاء
        </Button>
        <Button
          className="flex-1 rounded-xl gap-2"
          onClick={handleSubmit}
          disabled={submitting || rating === 0 || !content.trim()}
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} />}
          إرسال التقييم
        </Button>
      </div>
    </div>
  );
};

export default ReviewForm;
