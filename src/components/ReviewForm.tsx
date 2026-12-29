import { useState, useRef } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Star, Camera, Video, Loader2, X } from 'lucide-react';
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
  const { t } = useLanguage();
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

  async function uploadMedia(event: React.ChangeEvent<HTMLInputElement>, bucket: 'images' | 'videos') {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length || uploading || submitting) return;
    const video = bucket === 'videos';
    setUploading(true);
    try {
      for (const file of files) {
        if (file.size > (video ? 50 : 5) * 1024 * 1024) {
          toast({ title: t(video ? 'reviewVideoLimit' : 'imageTooLarge'), variant: 'destructive' });
          continue;
        }
        const name = `reviews/${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${file.name.split('.').pop()}`;
        const storage = supabase.storage.from(bucket);
        const { error } = await storage.upload(name, file);
        if (error) throw error;
        const url = storage.getPublicUrl(name).data.publicUrl;
        if (video) setVideoUrl(url);
        else setImages(prev => [...prev, url]);
      }
    } catch {
      toast({ title: t('reviewUploadFailed'), variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  }

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({ title: t('ratingRequired'), variant: 'destructive' });
      return;
    }
    if (!content.trim()) {
      toast({ title: t('reviewText'), variant: 'destructive' });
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
      <p className="text-center text-sm text-muted-foreground"><bdi>{productName}</bdi></p>

      {/* Star Rating */}
      <div role="group" aria-label={t('ratingRequired')} className="flex justify-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            aria-pressed={star === rating}
            aria-label={star + ' / 5'}
            onClick={() => setRating(star)}
            onMouseEnter={() => setHoveredRating(star)}
            onMouseLeave={() => setHoveredRating(0)}
            className="grid size-11 place-items-center rounded-lg transition-transform hover:scale-110"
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
        aria-label={t('reviewText')}
        placeholder={t('reviewText')}
        className="min-h-[100px] resize-none rounded-2xl"
        maxLength={1000}
      />

      <p className="rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">
        {t('photosEqualGift')} · {t('videoEqualBiggerGift')}
      </p>

      {/* Upload Buttons */}
      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          className="flex-1 gap-2 rounded-xl h-11"
          onClick={() => imageInputRef.current?.click()}
          disabled={uploading || submitting}
        >
          <Camera size={18} />
          {t('reviewPhotos')} ({images.length})
        </Button>
        <Button
          type="button"
          variant="outline"
          className={`flex-1 gap-2 rounded-xl h-11 ${videoUrl ? 'border-success text-success' : ''}`}
          onClick={() => videoInputRef.current?.click()}
          disabled={uploading || submitting || !!videoUrl}
        >
          <Video size={18} />
          {t(videoUrl ? 'reviewUploaded' : 'reviewVideo')}
        </Button>
      </div>

      <input ref={imageInputRef} type="file" accept="image/*" multiple className="hidden" onChange={e => uploadMedia(e, 'images')} />
      <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={e => uploadMedia(e, 'videos')} />

      {/* Preview Images */}
      {images.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {images.map((img, i) => (
            <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-border">
              <img src={img} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                aria-label={t('delete') + ' · ' + t('attachedImage') + ' ' + (i + 1)}
                onClick={() => removeImage(i)}
                className="absolute top-0 right-0 size-8 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center text-xs"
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
          <video controls playsInline src={videoUrl} className="w-full h-32 object-cover" />
          <button
            type="button"
            aria-label={t('delete') + ' · ' + t('reviewVideo')}
            onClick={() => setVideoUrl(null)}
            className="absolute top-2 right-2 size-8 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {uploading && (
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
          <span role="status">{t('reviewUploading')}</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          className="flex-1 rounded-xl"
          onClick={onCancel}
          disabled={submitting || uploading}
        >
          {t('cancel')}
        </Button>
        <Button
          className="flex-1 rounded-xl gap-2 whitespace-normal px-2 text-sm"
          onClick={handleSubmit}
          disabled={submitting || uploading || rating === 0 || !content.trim()}
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <Star size={16} />}
          {t('submitReview')}
        </Button>
      </div>
    </div>
  );
};

export default ReviewForm;
