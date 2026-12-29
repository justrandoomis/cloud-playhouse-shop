import { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Star, UserRound, ChevronDown, ChevronUp } from 'lucide-react';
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
  <div role="img" aria-label={rating + ' / 5'} className="flex gap-0.5">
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
  const { t, language } = useLanguage();
  const [submitted, setSubmitted] = useState(false);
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
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Star size={20} className="text-warning fill-warning" />
          <h3 className="text-lg font-bold text-foreground">{t('productReviews')}</h3>
          {reviews.length > 0 && (
            <span className="text-sm text-muted-foreground">
              ({reviews.length})
            </span>
          )}
        </div>
        {canReview && eligibleOrderId && !submitted && (
          <Button
            size="sm"
            className="gap-1.5 rounded-full text-xs"
            onClick={() => setShowReviewForm(true)}
          >
            <Star size={14} />
            {t('rateProduct')}
          </Button>
        )}
      </div>

      {submitted && <p role="status" className="mb-3 rounded-xl bg-secondary p-3 text-sm">{t('reviewPending')}</p>}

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
        !submitted && <p className="text-sm text-muted-foreground">{t('noProductReviews')}</p>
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
                    <UserRound size={15} className="text-primary" />
                  </div>
                  <StarRating rating={review.rating} size={12} />
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(review.created_at).toLocaleDateString(language === 'ku' ? 'ckb-IQ' : language)}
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
                        alt={t('attachedImage') + ' ' + (i + 1)}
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

            </div>
          ))}

          {reviews.length > 3 && (
            <Button
              variant="ghost"
              className="w-full gap-1 text-sm text-muted-foreground"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? (
                <>{t('showLess')} <ChevronUp size={16} /></>
              ) : (
                <>{t('showMore')} ({reviews.length}) <ChevronDown size={16} /></>
              )}
            </Button>
          )}
        </div>
      )}

      {/* Review Form Dialog */}
      <Dialog open={showReviewForm} onOpenChange={setShowReviewForm}>
        <DialogContent aria-describedby={undefined} className="max-h-[92dvh] w-[94vw] max-w-md overflow-y-auto rounded-3xl bg-card p-4 sm:rounded-3xl sm:p-6">
          <DialogHeader>
            <DialogTitle className="px-9 text-center leading-relaxed">{t('rateProduct')}</DialogTitle>
          </DialogHeader>
          {eligibleOrderId && user && (
            <ReviewForm
              productId={productId}
              orderId={eligibleOrderId}
              userId={user.id}
              productName={productName}
              onSuccess={() => { setSubmitted(true); setShowReviewForm(false); }}
              onCancel={() => setShowReviewForm(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductReviews;
