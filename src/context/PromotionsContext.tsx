import React, { createContext, useContext, ReactNode } from 'react';
import { usePromotions, Promotion } from '@/hooks/usePromotions';

interface PromotionsContextType {
  promotions: Promotion[];
  loading: boolean;
  refetch: () => Promise<void>;
  addPromotion: (promo: Omit<Promotion, 'id' | 'createdAt'>) => Promise<{ success: boolean }>;
  updatePromotion: (id: string, updates: Partial<any>) => Promise<{ success: boolean }>;
  deletePromotion: (id: string) => Promise<{ success: boolean }>;
  getProductPromotion: (productId: string, categoryName: string) => Promotion | null;
}

const PromotionsContext = createContext<PromotionsContextType | undefined>(undefined);

export const PromotionsProvider = ({ children }: { children: ReactNode }) => {
  const promotionsData = usePromotions();

  return (
    <PromotionsContext.Provider value={promotionsData}>
      {children}
    </PromotionsContext.Provider>
  );
};

export const useSharedPromotions = () => {
  const context = useContext(PromotionsContext);
  if (!context) {
    throw new Error('useSharedPromotions must be used within a PromotionsProvider');
  }
  return context;
};
