import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface CouponValidation {
  isValid: boolean;
  discount: number;
  type: 'percentage' | 'fixed';
  code: string;
  message?: string;
}

export const useValidateCoupon = () => {
  const [loading, setLoading] = useState(false);

  const validateCoupon = async (code: string, orderTotal: number): Promise<CouponValidation> => {
    if (!code.trim()) {
      return { isValid: false, discount: 0, type: 'percentage', code: '', message: 'أدخل كود الكوبون' };
    }

    setLoading(true);
    try {
      const { data: coupon, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', code.toUpperCase())
        .eq('is_active', true)
        .single();

      if (error || !coupon) {
        return { isValid: false, discount: 0, type: 'percentage', code, message: 'كود غير صالح' };
      }

      // Check expiry
      if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
        return { isValid: false, discount: 0, type: 'percentage', code, message: 'الكوبون منتهي الصلاحية' };
      }

      // Check max uses
      if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
        return { isValid: false, discount: 0, type: 'percentage', code, message: 'الكوبون استنفذ عدد الاستخدامات' };
      }

      // Check minimum order
      if (coupon.min_order && orderTotal < coupon.min_order) {
        return { 
          isValid: false, 
          discount: 0, 
          type: 'percentage', 
          code, 
          message: `الحد الأدنى للطلب ${coupon.min_order.toLocaleString()} د.ع` 
        };
      }

      return {
        isValid: true,
        discount: Number(coupon.discount),
        type: coupon.type as 'percentage' | 'fixed',
        code: coupon.code,
      };
    } catch (err) {
      console.error('Error validating coupon:', err);
      return { isValid: false, discount: 0, type: 'percentage', code, message: 'حدث خطأ' };
    } finally {
      setLoading(false);
    }
  };

  const applyCoupon = (subtotal: number, validation: CouponValidation): number => {
    if (!validation.isValid) return 0;
    
    if (validation.type === 'percentage') {
      return Math.round(subtotal * (validation.discount / 100));
    }
    return Math.min(validation.discount, subtotal);
  };

  const incrementUsage = async (code: string) => {
    try {
      await supabase.rpc('increment_coupon_usage', { coupon_code: code.toUpperCase() });
    } catch (err) {
      console.error('Error incrementing coupon usage:', err);
    }
  };

  return { validateCoupon, applyCoupon, incrementUsage, loading };
};
