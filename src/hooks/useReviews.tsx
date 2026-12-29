import { useState, useEffect, useCallback } from 'react';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';
import { useLanguage } from '@/context/LanguageContext';
import { useQuery } from '@tanstack/react-query';

export interface ProductReview {
  id: string;
  user_id: string;
  product_id: string;
  order_id: string;
  rating: number;
  content: string;
  images: string[];
  video_url: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reward_type: string | null;
  reward_claimed: boolean;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  user_name?: string;
  product_name?: string;
}

export interface ReviewReward {
  id: string;
  reward_key: string;
  reward_type: string;
  discount_percentage: number;
  discount_fixed: number;
  gift_product_id: string | null;
  description: string | null;
  description_ar: string | null;
  is_active: boolean;
}

const toReview = (row: Tables<'product_reviews'>): ProductReview => ({
  ...row,
  status: row.status === 'approved' || row.status === 'rejected' ? row.status : 'pending',
  images: Array.isArray(row.images)
    ? row.images.filter((url): url is string => typeof url === 'string')
    : [],
  reward_claimed: row.reward_claimed ?? false,
});

const reviewError = (error: unknown, fallback = 'تعذّر إكمال الطلب') =>
  error instanceof Error && error.message ? error.message : fallback;

// Hook for product reviews (public)
export const useProductReviews = (productId: string | null) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [averageRating, setAverageRating] = useState(0);

  const fetchReviews = useCallback(async () => {
    if (!productId) {
      setReviews([]);
      setAverageRating(0);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('product_reviews')
        .select('*')
        .eq('product_id', productId)
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const mapped = (data || []).map(toReview);
      setReviews(mapped);
      const avg = mapped.length ? mapped.reduce((sum, r) => sum + r.rating, 0) / mapped.length : 0;
      setAverageRating(Math.round(avg * 10) / 10);
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  return { reviews, loading, averageRating, refetch: fetchReviews };
};

// Hook for checking if user can review a product
export const useCanReview = (productId: string | null, userId: string | null) => {
  const [canReview, setCanReview] = useState(false);
  const [eligibleOrderId, setEligibleOrderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const check = async () => {
      setCanReview(false);
      setEligibleOrderId(null);
      setLoading(true);
      if (!productId || !userId) {
        setCanReview(false);
        setLoading(false);
        return;
      }

      try {
        // Check for delivered orders containing this product
        const { data: orders } = await supabase
          .from('orders')
          .select('id, items, status')
          .eq('user_id', userId)
          .eq('status', 'delivered');

        if (!orders || orders.length === 0) {
          setCanReview(false);
          setLoading(false);
          return;
        }

        // Find order containing this product
        const eligibleOrder = orders.find(order =>
          Array.isArray(order.items) && order.items.some(item => {
            if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
            const product = item.product;
            return product && typeof product === 'object' && !Array.isArray(product) && product.id === productId;
          })
        );

        if (!eligibleOrder) {
          setCanReview(false);
          setLoading(false);
          return;
        }

        // Check if already reviewed
        const { data: existingReview, error } = await supabase
          .from('product_reviews')
          .select('id')
          .eq('user_id', userId)
          .eq('product_id', productId)
          .eq('order_id', eligibleOrder.id)
          .maybeSingle();

        if (error) throw error;
        setCanReview(!existingReview);
        setEligibleOrderId(existingReview ? null : eligibleOrder.id);
      } catch (err) {
        console.error('Error checking review eligibility:', err);
      } finally {
        setLoading(false);
      }
    };
    check();
  }, [productId, userId]);

  return { canReview, eligibleOrderId, loading };
};

// Hook for submitting reviews
export const useSubmitReview = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const submitReview = async (review: {
    user_id: string;
    product_id: string;
    order_id: string;
    rating: number;
    content: string;
    images: string[];
    video_url: string | null;
  }) => {
    setSubmitting(true);
    try {
      const reward_type = review.video_url ? 'video' : (review.images.length > 0 ? 'photo' : null);
      
      const { error } = await supabase
        .from('product_reviews')
        .insert({
          ...review,
          reward_type,
          status: 'pending',
        });

      if (error) throw error;

      toast({
        title: t('reviewSubmitted'),
        description: t('reviewPending'),
      });
      return true;
    } catch (err) {
      console.error('Error submitting review:', err);
      toast({
        title: t('reviewFailed'),
        variant: 'destructive',
      });
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  return { submitReview, submitting };
};

// Hook for admin review management
export const useAdminReviews = () => {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [rewards, setRewards] = useState<ReviewReward[]>([]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('product_reviews')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews((data || []).map(toReview));
    } catch (err) {
      console.error('Error fetching admin reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRewards = async () => {
    const { data } = await supabase
      .from('review_rewards')
      .select('*');
    if (data) setRewards(data.map(reward => ({
      ...reward,
      discount_percentage: reward.discount_percentage ?? 0,
      discount_fixed: reward.discount_fixed ?? 0,
      is_active: reward.is_active ?? false,
    })));
  };

  const updateReviewStatus = async (reviewId: string, status: 'approved' | 'rejected', adminNote?: string) => {
    try {
      const updateData: TablesUpdate<'product_reviews'> = { status };
      if (adminNote) updateData.admin_note = adminNote;

      const { error } = await supabase
        .from('product_reviews')
        .update(updateData)
        .eq('id', reviewId);

      if (error) throw error;

      // If approved and has reward_type, create reward claim
      if (status === 'approved') {
        const review = reviews.find(r => r.id === reviewId);
        if (review?.reward_type && !review.reward_claimed) {
          const rewardKey = review.reward_type === 'video' ? 'video_reward' : 'photo_reward';
          const reward = rewards.find(r => r.reward_key === rewardKey && r.is_active);
          
          if (reward) {
            // Generate a coupon code
            const couponCode = `REV-${Date.now().toString(36).toUpperCase()}`;
            
            // Create coupon in coupons table
            if (reward.reward_type === 'discount' && (reward.discount_percentage > 0 || reward.discount_fixed > 0)) {
              await supabase.from('coupons').insert({
                code: couponCode,
                type: reward.discount_percentage > 0 ? 'percentage' : 'fixed',
                discount: reward.discount_percentage > 0 ? reward.discount_percentage : reward.discount_fixed,
                max_uses: 1,
                is_active: true,
              });
            }

            await supabase.from('user_reward_claims').insert({
              user_id: review.user_id,
              review_id: reviewId,
              reward_id: reward.id,
              coupon_code: couponCode,
              gift_product_id: reward.gift_product_id,
            });

            // Mark reward as claimed on review
            await supabase.from('product_reviews')
              .update({ reward_claimed: true })
              .eq('id', reviewId);
          }
        }
      }

      setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, status, admin_note: adminNote || r.admin_note } : r));
      toast({ title: status === 'approved' ? 'تمت الموافقة ✅' : 'تم الرفض ❌' });
      return true;
    } catch (err) {
      toast({ title: 'خطأ', description: reviewError(err), variant: 'destructive' });
      return false;
    }
  };

  const updateReward = async (rewardId: string, updates: Partial<ReviewReward>) => {
    try {
      const { error } = await supabase
        .from('review_rewards')
        .update(updates)
        .eq('id', rewardId);

      if (error) throw error;
      setRewards(prev => prev.map(r => r.id === rewardId ? { ...r, ...updates } : r));
      toast({ title: 'تم تحديث المكافأة ✅' });
    } catch (err) {
      toast({ title: 'خطأ', description: reviewError(err), variant: 'destructive' });
    }
  };

  const deleteReview = async (reviewId: string) => {
    try {
      const { error } = await supabase
        .from('product_reviews')
        .delete()
        .eq('id', reviewId);

      if (error) throw error;
      setReviews(prev => prev.filter(r => r.id !== reviewId));
      toast({ title: 'تم حذف التقييم' });
    } catch (err) {
      toast({ title: 'خطأ', description: reviewError(err), variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchReviews();
    fetchRewards();
  }, []);

  return { reviews, loading, rewards, fetchReviews, updateReviewStatus, updateReward, deleteReview };
};

// Hook for approved review media (for Reels integration)
export const useReviewMedia = (enabled: boolean) => useQuery({
  queryKey: ['approved-review-media'],
  enabled,
  staleTime: 60_000,
  retry: 1,
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase
      .from('product_reviews')
      .select('id, product_id, rating, content, video_url, images')
      .eq('status', 'approved')
      .or('video_url.not.is.null,images.neq.[]')
      .order('created_at', { ascending: false })
      .abortSignal(signal);
    if (error) throw error;
    return data.map(row => ({
      ...row,
      images: Array.isArray(row.images)
        ? row.images.filter((url): url is string => typeof url === 'string' && !!url.trim())
        : [],
    })).filter(row => row.video_url?.trim() || row.images.length > 0);
  },
});

export type ReviewMedia = NonNullable<ReturnType<typeof useReviewMedia>['data']>[number];
