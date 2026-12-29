import { useState, useEffect, type ReactNode } from 'react';
import type { Product, CartItem, Bundle } from '@/types';
import { cartWithoutBundle, restoreCart } from '@/lib/cart';
import { useProducts } from '@/hooks/useProducts';
import { StoreContext } from '@/context/StoreContext';

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  const { products, loading: productsLoading, error: productsError, refetch: refetchProducts } = useProducts();

  // Load cart from localStorage for non-logged-in users
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return restoreCart(localStorage.getItem('cute_smile_cart'));
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
    }
    return [];
  });

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('cute_smile_cart', JSON.stringify(cart));
    } catch (error) {
      console.error('Error saving cart to localStorage:', error);
    }
  }, [cart]);
  const [searchQuery, setSearchQuery] = useState('');

  const addToCart = (product: Product, variant?: Product['variants'][0]) => {
    setCart((prev) => {
      const existing = prev.find(
        (item) =>
          item.product.id === product.id &&
          item.selectedVariant?.id === variant?.id &&
          !item.bundleInstanceId
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.selectedVariant?.id === variant?.id && !item.bundleInstanceId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1, selectedVariant: variant }];
    });
  };

  const addBundleToCart = (bundle: Bundle, productsInBundle: Product[]) => {
    if (!productsInBundle || productsInBundle.length < 2) return;
    const instanceId = `bi_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const items: CartItem[] = productsInBundle.map((p) => ({
      product: p,
      quantity: 1,
      bundleId: bundle.id,
      bundleInstanceId: instanceId,
      bundleTitle: bundle.title,
      bundlePrice: bundle.bundlePrice,
      bundleProductIds: bundle.productIds,
    }));
    setCart((prev) => [...prev, ...items]);
  };

  // Strip bundle metadata from all items sharing the given instanceId
  const dissociateBundle = (items: CartItem[], instanceId: string): CartItem[] =>
    items.map((it) =>
      it.bundleInstanceId === instanceId
        ? { ...it, bundleId: undefined, bundleInstanceId: undefined, bundleTitle: undefined, bundlePrice: undefined, bundleProductIds: undefined }
        : it
    );

  const removeFromCart = (productId: string, variantId?: string, bundleInstanceId?: string) => {
    setCart((prev) => {
      const targetIdx = prev.findIndex(
        (it) =>
          it.product.id === productId &&
          it.selectedVariant?.id === variantId &&
          it.bundleInstanceId === bundleInstanceId
      );
      if (targetIdx === -1) return prev;
      const target = prev[targetIdx];
      let next = prev;
      if (target.bundleInstanceId) {
        next = dissociateBundle(next, target.bundleInstanceId);
      }
      return next.filter((_, i) => i !== targetIdx);
    });
  };

  const updateCartQuantity = (productId: string, quantity: number, variantId?: string, bundleInstanceId?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId, bundleInstanceId);
      return;
    }
    setCart((prev) => {
      const targetIdx = prev.findIndex(
        (it) =>
          it.product.id === productId &&
          it.selectedVariant?.id === variantId &&
          it.bundleInstanceId === bundleInstanceId
      );
      if (targetIdx === -1) return prev;
      const target = prev[targetIdx];
      let next = prev;
      if (target.bundleInstanceId) {
        next = dissociateBundle(next, target.bundleInstanceId);
      }
      return next.map((it, i) => (i === targetIdx ? { ...it, quantity } : it));
    });
  };

  const removeBundle = (instanceId: string) => setCart(prev => cartWithoutBundle(prev, instanceId));
  const clearCart = () => setCart([]);

  const getCartItemsCount = () =>
    cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        products,
        productsLoading,
        productsError,
        refetchProducts,
        cart,
        addToCart,
        addBundleToCart,
        removeFromCart,
        removeBundle,
        updateCartQuantity,
        clearCart,
        getCartItemsCount,
        searchQuery,
        setSearchQuery,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};
