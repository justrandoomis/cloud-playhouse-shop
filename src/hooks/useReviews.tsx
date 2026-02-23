import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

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

// Hook for product reviews (public)
export const useProductReviews = (productId: string | null) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [averageRating, setAverageRating] = useState(0);

  const fetchReviews = useCallback(async () => {
    if (!productId) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('product_reviews' as any)
        .select('*')
        .eq('product_id', productId)
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const mapped = (data || []).map((r: any) => ({
        ...r,
        images: r.images || [],
      }));
      setReviews(mapped);
      
      if (mapped.length > 0) {
        const avg = mapped.reduce((sum: number, r: any) => sum + r.rating, 0) / mapped.length;
        setAverageRating(Math.round(avg * 10) / 10);
      }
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
        const eligibleOrder = orders.find((order: any) => {
          const items = order.items as any[];
          return items?.some((item: any) => item.product?.id === productId);
        });

        if (!eligibleOrder) {
          setCanReview(false);
          setLoading(false);
          return;
        }

        // Check if already reviewed
        const { data: existingReview } = await supabase
          .from('product_reviews' as any)
          .select('id')
          .eq('user_id', userId)
          .eq('product_id', productId)
          .eq('order_id', eligibleOrder.id)
          .maybeSingle();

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
        .from('product_reviews' as any)
        .insert({
          ...review,
          reward_type,
          status: 'pending',
        } as any);

      if (error) throw error;

      toast({
        title: 'تم إرسال التقييم ✨',
        description: 'سيتم مراجعته من قبل الإدارة قبل النشر',
      });
      return true;
    } catch (err: any) {
      console.error('Error submitting review:', err);
      toast({
        title: 'خطأ',
        description: err.message || 'فشل في إرسال التقييم',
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
        .from('product_reviews' as any)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews((data || []).map((r: any) => ({ ...r, images: r.images || [] })));
    } catch (err) {
      console.error('Error fetching admin reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRewards = async () => {
    const { data } = await supabase
      .from('review_rewards' as any)
      .select('*');
    if (data) setRewards(data as any);
  };

  const updateReviewStatus = async (reviewId: string, status: 'approved' | 'rejected', adminNote?: string) => {
    try {
      const updateData: any = { status };
      if (adminNote) updateData.admin_note = adminNote;

      const { error } = await supabase
        .from('product_reviews' as any)
        .update(updateData)
        .eq('id', reviewId);

      if (error) throw error;

      // If approved and has reward_type, create reward claim
      if (status === 'approved') {
        const review = reviews.find(r => r.id === reviewId);
        if (review?.reward_type) {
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

            await supabase.from('user_reward_claims' as any).insert({
              user_id: review.user_id,
              review_id: reviewId,
              reward_id: reward.id,
              coupon_code: couponCode,
              gift_product_id: reward.gift_product_id,
            } as any);

            // Mark reward as claimed on review
            await supabase.from('product_reviews' as any)
              .update({ reward_claimed: true } as any)
              .eq('id', reviewId);
          }
        }
      }

      setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, status, admin_note: adminNote || r.admin_note } : r));
      toast({ title: status === 'approved' ? 'تمت الموافقة ✅' : 'تم الرفض ❌' });
      return true;
    } catch (err: any) {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' });
      return false;
    }
  };

  const updateReward = async (rewardId: string, updates: Partial<ReviewReward>) => {
    try {
      const { error } = await supabase
        .from('review_rewards' as any)
        .update(updates as any)
        .eq('id', rewardId);

      if (error) throw error;
      setRewards(prev => prev.map(r => r.id === rewardId ? { ...r, ...updates } : r));
      toast({ title: 'تم تحديث المكافأة ✅' });
    } catch (err: any) {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' });
    }
  };

  const deleteReview = async (reviewId: string) => {
    try {
      const { error } = await supabase
        .from('product_reviews' as any)
        .delete()
        .eq('id', reviewId);

      if (error) throw error;
      setReviews(prev => prev.filter(r => r.id !== reviewId));
      toast({ title: 'تم حذف التقييم' });
    } catch (err: any) {
      toast({ title: 'خطأ', description: err.message, variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchReviews();
    fetchRewards();
  }, []);

  return { reviews, loading, rewards, fetchReviews, updateReviewStatus, updateReward, deleteReview };
};

// Hook for approved review media (for Reels integration)
export const useReviewMedia = () => {
  const [mediaReviews, setMediaReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data, error } = await supabase
          .from('product_reviews' as any)
          .select('*')
          .eq('status', 'approved')
          .or('video_url.neq.null,images.neq.[]')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setMediaReviews((data || []).filter((r: any) => r.video_url || (r.images && (r.images as any[]).length > 0)).map((r: any) => ({ ...r, images: r.images || [] })));
      } catch (err) {
        console.error('Error fetching review media:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  return { mediaReviews, loading };
};
