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
      const { data, error } = await supabase.rpc('validate_coupon' as any, {
        p_code: code.toUpperCase(),
        p_total: orderTotal,
      });

      if (error) {
        return { isValid: false, discount: 0, type: 'percentage', code, message: 'حدث خطأ' };
      }

      const row = Array.isArray(data) ? data[0] : data;
      if (!row) {
        return { isValid: false, discount: 0, type: 'percentage', code, message: 'كود غير صالح' };
      }

      return {
        isValid: !!row.is_valid,
        discount: Number(row.discount || 0),
        type: (row.type as 'percentage' | 'fixed') || 'percentage',
        code: row.code || code,
        message: row.message || undefined,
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
