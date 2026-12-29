import { type ReactNode } from 'react';
import { usePromotions } from '@/hooks/usePromotions';
import { PromotionsContext } from '@/context/PromotionsContext';

export const PromotionsProvider = ({ children }: { children: ReactNode }) => {
  const promotionsData = usePromotions();

  return (
    <PromotionsContext.Provider value={promotionsData}>
      {children}
    </PromotionsContext.Provider>
  );
};
