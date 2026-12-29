import { createContext, useContext } from 'react';
import type { Product, CartItem, Bundle } from '@/types';

interface StoreContextType {
  products: Product[];
  productsLoading: boolean;
  productsError: string | null;
  refetchProducts: () => Promise<void>;
  cart: CartItem[];
  addToCart: (product: Product, variant?: Product['variants'][0]) => void;
  addBundleToCart: (bundle: Bundle, products: Product[]) => void;
  removeFromCart: (productId: string, variantId?: string, bundleInstanceId?: string) => void;
  updateCartQuantity: (productId: string, quantity: number, variantId?: string, bundleInstanceId?: string) => void;
  removeBundle: (instanceId: string) => void;
  clearCart: () => void;
  getCartItemsCount: () => number;

  // Search
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
}

export const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};