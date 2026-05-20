import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, CartItem, Order, DeliveryAddress, IRAQI_PROVINCES, Bundle } from '@/types';
import { mockOrders } from '@/data/mockData';
import { supabase } from '@/integrations/supabase/client';

interface StoreContextType {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  cart: CartItem[];
  addToCart: (product: Product, variant?: Product['variants'][0]) => void;
  addBundleToCart: (bundle: Bundle, products: Product[]) => void;
  removeFromCart: (productId: string, variantId?: string, bundleInstanceId?: string) => void;
  updateCartQuantity: (productId: string, quantity: number, variantId?: string, bundleInstanceId?: string) => void;
  clearCart: () => void;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  addOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  deleteOrder: (orderId: string) => void;
  getCartTotal: () => number;
  getCartItemsCount: () => number;
  
  // Addresses
  addresses: DeliveryAddress[];
  addAddress: (address: DeliveryAddress) => void;
  updateAddress: (address: DeliveryAddress) => void;
  deleteAddress: (addressId: string) => void;
  setDefaultAddress: (addressId: string) => void;
  getDefaultAddress: () => DeliveryAddress | undefined;
  
  // Notifications (kept for backward compatibility, now just delegates)
  notifications: { id: string; title: string; message: string; type: string; read: boolean; createdAt: Date }[];
  addNotification: (notification: { title: string; message: string; type: string }) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  getUnreadCount: () => number;
  
  // Delivery prices
  deliveryPrices: Record<string, number>;
  updateDeliveryPrice: (province: string, price: number) => void;
  getDeliveryPrice: (province: string) => number;
  
  // Search
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Fetch products from database
  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('products_public' as any)
        .select('*')
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setProducts(data.map((p: any) => ({
          id: p.id,
          name: p.name,
          description: p.description || '',
          price: Number(p.price),
          cost: 0,
          image: p.image || '/logo.png',
          images: p.images || [],
          category: p.category,
          stock: p.stock || 0,
          createdAt: new Date(p.created_at),
          variants: p.variants || [],
          videoUrl: p.video_url || '',
        })));
      }
    };
    fetchProducts();
  }, []);
  // Load cart from localStorage for non-logged-in users
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const savedCart = localStorage.getItem('cute_smile_cart');
      if (savedCart) {
        return JSON.parse(savedCart);
      }
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
    }
    return [];
  });
  const [orders, setOrders] = useState<Order[]>(mockOrders);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('cute_smile_cart', JSON.stringify(cart));
    } catch (error) {
      console.error('Error saving cart to localStorage:', error);
    }
  }, [cart]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  // Local notifications (for non-DB notifications like order placed)
  const [notifications, setNotifications] = useState<{ id: string; title: string; message: string; type: string; read: boolean; createdAt: Date }[]>([]);
  const [deliveryPrices, setDeliveryPrices] = useState<Record<string, number>>(IRAQI_PROVINCES);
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
      const target = prev.find(
        (it) =>
          it.product.id === productId &&
          it.selectedVariant?.id === variantId &&
          it.bundleInstanceId === bundleInstanceId
      );
      let next = prev;
      if (target?.bundleInstanceId) {
        next = dissociateBundle(next, target.bundleInstanceId);
      }
      return next.filter(
        (it) =>
          !(
            it.product.id === productId &&
            it.selectedVariant?.id === variantId &&
            // after dissociation, instanceId is undefined for siblings; match target by reference id
            (target?.bundleInstanceId ? true : it.bundleInstanceId === bundleInstanceId) &&
            // but only remove the specific target line, not other siblings
            it === (target?.bundleInstanceId
              ? next.find((x) => x.product.id === productId && x.selectedVariant?.id === variantId && x.bundleId === undefined && x !== undefined) || it
              : it)
          )
      );
    });
  };

  const updateCartQuantity = (productId: string, quantity: number, variantId?: string, bundleInstanceId?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId, bundleInstanceId);
      return;
    }
    setCart((prev) => {
      const target = prev.find(
        (it) =>
          it.product.id === productId &&
          it.selectedVariant?.id === variantId &&
          it.bundleInstanceId === bundleInstanceId
      );
      let next = prev;
      if (target?.bundleInstanceId) {
        next = dissociateBundle(next, target.bundleInstanceId);
      }
      return next.map((it) =>
        it.product.id === productId && it.selectedVariant?.id === variantId && it === (target ? next.find((x) => x.product.id === productId && x.selectedVariant?.id === variantId) : it)
          ? { ...it, quantity }
          : it
      );
    });
  };

  const clearCart = () => setCart([]);

  const addOrder = (order: Order) => {
    setOrders((prev) => [order, ...prev]);
    addNotification({
      title: 'طلب جديد',
      message: `تم استلام طلبك رقم ${order.id}`,
      type: 'order',
    });
  };

  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? { ...order, status, updatedAt: new Date() }
          : order
      )
    );
  };

  const deleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((order) => order.id !== orderId));
  };

  const getCartTotal = () =>
    cart.reduce((sum, item) => {
      const price = item.selectedVariant?.price ?? item.product.price;
      return sum + price * item.quantity;
    }, 0);

  const getCartItemsCount = () =>
    cart.reduce((sum, item) => sum + item.quantity, 0);

  // Address functions
  const addAddress = (address: DeliveryAddress) => {
    if (address.isDefault) {
      setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: false })));
    }
    setAddresses((prev) => [...prev, address]);
  };

  const updateAddress = (address: DeliveryAddress) => {
    if (address.isDefault) {
      setAddresses((prev) => 
        prev.map((a) => 
          a.id === address.id ? address : { ...a, isDefault: false }
        )
      );
    } else {
      setAddresses((prev) => 
        prev.map((a) => a.id === address.id ? address : a)
      );
    }
  };

  const deleteAddress = (addressId: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== addressId));
  };

  const setDefaultAddress = (addressId: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({
        ...a,
        isDefault: a.id === addressId,
      }))
    );
  };

  const getDefaultAddress = () => addresses.find((a) => a.isDefault) || addresses[0];

  // Notification functions
  const addNotification = (notification: { title: string; message: string; type: string }) => {
    setNotifications((prev) => [
      {
        ...notification,
        id: `notif_${Date.now()}`,
        createdAt: new Date(),
        read: false,
      },
      ...prev,
    ]);
  };

  const markNotificationRead = (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const getUnreadCount = () => notifications.filter((n) => !n.read).length;

  // Delivery price functions
  const updateDeliveryPrice = (province: string, price: number) => {
    setDeliveryPrices((prev) => ({ ...prev, [province]: price }));
  };

  const getDeliveryPrice = (province: string) => deliveryPrices[province] || 10000;

  return (
    <StoreContext.Provider
      value={{
        products,
        setProducts,
        selectedProduct,
        setSelectedProduct,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        orders,
        setOrders,
        addOrder,
        updateOrderStatus,
        deleteOrder,
        getCartTotal,
        getCartItemsCount,
        addresses,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        getDefaultAddress,
        notifications,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        getUnreadCount,
        deliveryPrices,
        updateDeliveryPrice,
        getDeliveryPrice,
        searchQuery,
        setSearchQuery,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};