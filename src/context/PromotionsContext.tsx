import { createContext, useContext } from 'react';
import type { Promotion } from '@/hooks/usePromotions';

interface PromotionsContextType {
  promotions: Promotion[];
  loading: boolean;
  failed: boolean;
  refetch: () => Promise<void>;
  addPromotion: (promo: Omit<Promotion, 'id' | 'createdAt'>) => Promise<{ success: boolean }>;
  updatePromotion: (id: string, updates: Partial<Promotion>) => Promise<{ success: boolean }>;
  deletePromotion: (id: string) => Promise<{ success: boolean }>;
  getProductPromotion: (productId: string, categoryName: string) => Promotion | null;
}

export const PromotionsContext = createContext<PromotionsContextType | undefined>(undefined);

export const useSharedPromotions = () => {
  const context = useContext(PromotionsContext);
  if (!context) {
    throw new Error('useSharedPromotions must be used within a PromotionsProvider');
  }
  return context;
};
