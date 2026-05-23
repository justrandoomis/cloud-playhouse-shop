import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Order, CartItem, OrderStatus, OrderExtraCost } from '@/types';
import { useToast } from './use-toast';

// Convert database row to Order type
const mapDbOrderToOrder = (dbOrder: any): Order => ({
  id: dbOrder.order_number || dbOrder.id,
  items: (dbOrder.items as CartItem[]) || [],
  customerName: dbOrder.customer_name,
  customerPhone: dbOrder.customer_phone,
  customerAddress: dbOrder.customer_address,
  province: dbOrder.province,
  deliveryPrice: Number(dbOrder.delivery_price),
  notes: dbOrder.notes,
  status: dbOrder.status as OrderStatus,
  totalPrice: Number(dbOrder.total_price),
  totalCost: Number(dbOrder.total_cost),
  extraCosts: Array.isArray(dbOrder.extra_costs) ? dbOrder.extra_costs : [],
  createdAt: new Date(dbOrder.created_at),
  updatedAt: new Date(dbOrder.updated_at),
});

// Hook for user's own orders (Profile page)
export const useUserOrders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setOrders((data || []).map(mapDbOrderToOrder));
      setError(null);
    } catch (err: any) {
      console.error('Error fetching user orders:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [user?.id]);

  const cancelOrder = async (orderDbId: string) => {
    const { error } = await supabase.rpc('cancel_user_order' as any, { p_order_id: orderDbId });
    if (error) throw error;
    await fetchOrders();
  };

  return { orders, loading, error, refetch: fetchOrders, cancelOrder };
};


// Helper to adjust stock
const adjustStock = async (items: CartItem[], direction: 'increase' | 'decrease') => {
  const multiplier = direction === 'increase' ? 1 : -1;
  for (const item of items) {
    const productId = item.product.id;
    const quantity = item.quantity;
    const variantId = item.selectedVariant?.id;

    const { data: productData } = await supabase
      .from('products')
      .select('stock, variants')
      .eq('id', productId)
      .single();

    if (productData) {
      if (variantId && productData.variants) {
        const variants = productData.variants as any[];
        const updatedVariants = variants.map(v =>
          v.id === variantId
            ? { ...v, stock: Math.max(0, (v.stock || 0) + quantity * multiplier) }
            : v
        );
        await supabase.from('products').update({ variants: updatedVariants }).eq('id', productId);
      } else {
        const newStock = Math.max(0, (productData.stock || 0) + quantity * multiplier);
        await supabase.from('products').update({ stock: newStock }).eq('id', productId);
      }
    }
  }
};

// Hook for admin orders management
export const useAdminOrders = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setOrders((data || []).map(mapDbOrderToOrder));
      setError(null);
    } catch (err: any) {
      console.error('Error fetching admin orders:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      // Find the order by order_number or id
      const order = orders.find(o => o.id === orderId);
      if (!order) {
        toast({ title: 'خطأ', description: 'الطلب غير موجود', variant: 'destructive' });
        return false;
      }

      const { error: updateError } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('order_number', orderId);

      if (updateError) throw updateError;

      // When order is cancelled or returned, restore stock
      if ((newStatus === 'cancelled' || newStatus === 'returned') && order.status !== 'cancelled' && order.status !== 'returned') {
        await adjustStock(order.items, 'increase');
      }

      // Update local state
      setOrders(prev => prev.map(o => 
        o.id === orderId ? { ...o, status: newStatus, updatedAt: new Date() } : o
      ));

      return true;
    } catch (err: any) {
      console.error('Error updating order status:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث حالة الطلب', variant: 'destructive' });
      return false;
    }
  };

  const deleteOrder = async (orderId: string) => {
    try {
      // Find the order to restore stock
      const order = orders.find(o => o.id === orderId);
      if (order && order.items) {
        // Restore stock for each item before deleting
        for (const item of order.items) {
          try {
            await supabase.rpc('restore_stock' as any, {
              p_product_id: item.product.id,
              p_quantity: item.quantity,
              p_variant_id: item.selectedVariant?.id || null,
            });
          } catch (stockErr) {
            console.error('Error restoring stock for item:', item.product.id, stockErr);
          }
        }
      }

      const { error: deleteError } = await supabase
        .from('orders')
        .delete()
        .eq('order_number', orderId);

      if (deleteError) throw deleteError;

      // Update local state
      setOrders(prev => prev.filter(o => o.id !== orderId));

      return true;
    } catch (err: any) {
      console.error('Error deleting order:', err);
      toast({ title: 'خطأ', description: 'فشل في حذف الطلب', variant: 'destructive' });
      return false;
    }
  };

  const updateOrderDetails = async (
    orderId: string, 
    updates: { 
      customerName?: string; 
      customerPhone?: string; 
      customerAddress?: string;
      province?: string;
      deliveryPrice?: number;
      totalPrice?: number;
      totalCost?: number;
      notes?: string;
      items?: CartItem[];
      extraCosts?: OrderExtraCost[];
    }
  ) => {
    try {
      const updateData: any = { updated_at: new Date().toISOString() };
      if (updates.customerName !== undefined) updateData.customer_name = updates.customerName;
      if (updates.customerPhone !== undefined) updateData.customer_phone = updates.customerPhone;
      if (updates.customerAddress !== undefined) updateData.customer_address = updates.customerAddress;
      if (updates.province !== undefined) updateData.province = updates.province;
      if (updates.deliveryPrice !== undefined) updateData.delivery_price = updates.deliveryPrice;
      if (updates.totalPrice !== undefined) updateData.total_price = updates.totalPrice;
      if (updates.totalCost !== undefined) updateData.total_cost = updates.totalCost;
      if (updates.notes !== undefined) updateData.notes = updates.notes;
      if (updates.items !== undefined) updateData.items = updates.items;
      if (updates.extraCosts !== undefined) updateData.extra_costs = updates.extraCosts;

      const { error: updateError } = await supabase
        .from('orders')
        .update(updateData)
        .eq('order_number', orderId);

      if (updateError) throw updateError;

      // Update local state
      setOrders(prev => prev.map(o => 
        o.id === orderId ? { 
          ...o, 
          ...updates,
          updatedAt: new Date() 
        } : o
      ));

      return true;
    } catch (err: any) {
      console.error('Error updating order details:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث تفاصيل الطلب', variant: 'destructive' });
      return false;
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return { 
    orders, 
    loading, 
    error, 
    refetch: fetchOrders, 
    updateOrderStatus, 
    deleteOrder,
    updateOrderDetails 
  };
};
