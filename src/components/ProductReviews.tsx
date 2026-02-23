import { useState } from 'react';
import { Star, ThumbsUp, Camera, Video, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProductReviews, useCanReview } from '@/hooks/useReviews';
import { useAuth } from '@/hooks/useAuth';
import ReviewForm from './ReviewForm';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface ProductReviewsProps {
  productId: string;
  productName: string;
}

const StarRating = ({ rating, size = 14 }: { rating: number; size?: number }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        size={size}
        className={star <= rating ? 'text-warning fill-warning' : 'text-border'}
      />
    ))}
  </div>
);

const ProductReviews = ({ productId, productName }: ProductReviewsProps) => {
  const { reviews, loading, averageRating } = useProductReviews(productId);
  const { user } = useAuth();
  const { canReview, eligibleOrderId } = useCanReview(productId, user?.id || null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const displayedReviews = showAll ? reviews : reviews.slice(0, 3);

  if (loading) return null;

  return (
    <div className="mt-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Star size={20} className="text-warning fill-warning" />
          <h3 className="text-lg font-bold text-foreground">التقييمات</h3>
          {reviews.length > 0 && (
            <span className="text-sm text-muted-foreground">
              ({averageRating} / 5) · {reviews.length} تقييم
            </span>
          )}
        </div>
        {canReview && eligibleOrderId && (
          <Button
            size="sm"
            className="gap-1.5 rounded-full text-xs"
            onClick={() => setShowReviewForm(true)}
          >
            <Star size={14} />
            قيّم المنتج
          </Button>
        )}
      </div>

      {/* Average Rating Bar */}
      {reviews.length > 0 && (
        <div className="bg-secondary/50 rounded-2xl p-3 mb-4">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-foreground">{averageRating}</p>
              <StarRating rating={Math.round(averageRating)} size={12} />
            </div>
            <div className="flex-1 space-y-1">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviews.filter(r => r.rating === star).length;
                const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-3 text-muted-foreground">{star}</span>
                    <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                      <div
                        className="h-full bg-warning rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-muted-foreground text-left">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground text-sm">
          لا توجد تقييمات بعد
          {canReview && ' — كن أول من يقيّم!'}
        </div>
      ) : (
        <div className="space-y-3">
          {displayedReviews.map((review) => (
            <div
              key={review.id}
              className="bg-card border border-border/50 rounded-2xl p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center">
                    <span className="text-xs font-bold text-primary">م</span>
                  </div>
                  <StarRating rating={review.rating} size={12} />
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(review.created_at).toLocaleDateString('ar-IQ')}
                </span>
              </div>

              <p className="text-sm text-foreground leading-relaxed">{review.content}</p>

              {/* Review Images - clickable to open full size */}
              {review.images.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {review.images.map((img: string, i: number) => (
                    <a
                      key={i}
                      href={img}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        src={img}
                        alt="صورة التقييم"
                        className="w-20 h-20 rounded-xl object-cover border border-border/50 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                        loading="lazy"
                      />
                    </a>
                  ))}
                </div>
              )}

              {/* Review Video - with controls and poster */}
              {review.video_url && (
                <video
                  src={review.video_url}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-64 rounded-xl bg-black"
                />
              )}

              {/* Media badges */}
              <div className="flex gap-2">
                {review.images.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    <Camera size={10} /> {review.images.length} صور
                  </span>
                )}
                {review.video_url && (
                  <span className="inline-flex items-center gap-1 text-xs text-success bg-success/10 px-2 py-0.5 rounded-full">
                    <Video size={10} /> فيديو
                  </span>
                )}
              </div>
            </div>
          ))}

          {reviews.length > 3 && (
            <Button
              variant="ghost"
              className="w-full gap-1 text-sm text-muted-foreground"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? (
                <>عرض أقل <ChevronUp size={16} /></>
              ) : (
                <>عرض الكل ({reviews.length}) <ChevronDown size={16} /></>
              )}
            </Button>
          )}
        </div>
      )}

      {/* Review Form Dialog */}
      <Dialog open={showReviewForm} onOpenChange={setShowReviewForm}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-center">تقييم المنتج</DialogTitle>
          </DialogHeader>
          {eligibleOrderId && user && (
            <ReviewForm
              productId={productId}
              orderId={eligibleOrderId}
              userId={user.id}
              productName={productName}
              onSuccess={() => setShowReviewForm(false)}
              onCancel={() => setShowReviewForm(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductReviews;
