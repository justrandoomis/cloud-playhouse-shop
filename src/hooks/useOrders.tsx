import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json, Tables, TablesUpdate } from '@/integrations/supabase/types';
import { useAuth } from './useAuth';
import { Order, CartItem, OrderStatus, OrderExtraCost } from '@/types';
import { useToast } from './use-toast';

// Convert database row to Order type
const mapDbOrderToOrder = (dbOrder: Tables<'orders'>): Order => ({
  id: dbOrder.order_number || dbOrder.id,
  items: Array.isArray(dbOrder.items) ? dbOrder.items as unknown as CartItem[] : [],
  customerName: dbOrder.customer_name,
  customerPhone: dbOrder.customer_phone,
  customerAddress: dbOrder.customer_address,
  province: dbOrder.province,
  deliveryPrice: Number(dbOrder.delivery_price),
  notes: dbOrder.notes,
  status: dbOrder.status as OrderStatus,
  totalPrice: Number(dbOrder.total_price),
  totalCost: Number(dbOrder.total_cost),
  extraCosts: Array.isArray(dbOrder.extra_costs) ? dbOrder.extra_costs as unknown as OrderExtraCost[] : [],
  createdAt: new Date(dbOrder.created_at),
  updatedAt: new Date(dbOrder.updated_at),
});

// Hook for user's own orders (Profile page)
export const useUserOrders = (enabled = true) => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const userId = enabled ? user?.id : undefined;
  const request = useRef<symbol | null>(null);
  const fetchOrders = useCallback(async () => {
    const token = Symbol();
    request.current = token;
    if (!userId) {
      setError(null);
      setOrders([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      if (request.current !== token) return;
      setOrders((data || []).map(mapDbOrderToOrder));
      setError(null);
    } catch (err) {
      if (request.current !== token) return;
      console.error('Error fetching user orders:', err);
      setError((err instanceof Error ? err.message : String(err)));
    } finally {
      if (request.current === token) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setOrders([]);
    if (!userId) return;
    fetchOrders();
    return () => { request.current = null; };
  }, [fetchOrders, userId]);

  const cancelOrder = async (orderNumber: string) => {
    const { error } = await supabase.rpc('cancel_user_order', { p_order_number: orderNumber });
    if (error) throw error;
    await fetchOrders();
  };

  return { orders, loading, error, refetch: fetchOrders, cancelOrder };
};


const stockReleased = (status: OrderStatus) => status === 'cancelled' || status === 'returned';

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
    } catch (err) {
      console.error('Error fetching admin orders:', err);
      setError((err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  };

  const adjustStock = async (items: CartItem[], restore: boolean) => {
    let failed = false;
    for (const item of items) {
      const { error } = await supabase.rpc(restore ? 'restore_stock' : 'deduct_stock', {
        p_product_id: item.product.id,
        p_quantity: item.quantity,
        p_variant_id: item.selectedVariant?.id,
      });
      if (error) failed = true;
    }
    if (failed) {
      toast({ title: 'تم تعديل الطلب، تعذّر تحديث المخزون بالكامل', description: 'يرجى مراجعة الكميات', variant: 'destructive' });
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

      // Guard against a second status change from another tab or administrator.
      const { data, error: updateError } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('order_number', orderId)
        .eq('status', order.status)
        .select('*')
        .single();

      if (updateError) throw updateError;
      if (stockReleased(newStatus) !== stockReleased(order.status)) {
        await adjustStock(mapDbOrderToOrder(data).items, stockReleased(newStatus));
      }

      // Update local state
      setOrders(prev => prev.map(o => 
        o.id === orderId ? { ...o, status: newStatus, updatedAt: new Date() } : o
      ));

      return true;
    } catch (err) {
      console.error('Error updating order status:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث حالة الطلب', variant: 'destructive' });
      return false;
    }
  };

  const deleteOrder = async (orderId: string) => {
    try {
      // Use the row that was actually removed. Cancelled and returned
      // orders have already released their stock.
      const { data, error: deleteError } = await supabase
        .from('orders')
        .delete()
        .eq('order_number', orderId)
        .select('*')
        .single();

      if (deleteError) throw deleteError;
      const deleted = mapDbOrderToOrder(data);
      if (!stockReleased(deleted.status)) await adjustStock(deleted.items, true);

      // Update local state
      setOrders(prev => prev.filter(o => o.id !== orderId));

      return true;
    } catch (err) {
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
      const updateData: TablesUpdate<'orders'> = { updated_at: new Date().toISOString() };
      if (updates.customerName !== undefined) updateData.customer_name = updates.customerName;
      if (updates.customerPhone !== undefined) updateData.customer_phone = updates.customerPhone;
      if (updates.customerAddress !== undefined) updateData.customer_address = updates.customerAddress;
      if (updates.province !== undefined) updateData.province = updates.province;
      if (updates.deliveryPrice !== undefined) updateData.delivery_price = updates.deliveryPrice;
      if (updates.totalPrice !== undefined) updateData.total_price = updates.totalPrice;
      if (updates.totalCost !== undefined) updateData.total_cost = updates.totalCost;
      if (updates.notes !== undefined) updateData.notes = updates.notes;
      if (updates.items !== undefined) updateData.items = updates.items as unknown as Json;
      if (updates.extraCosts !== undefined) updateData.extra_costs = updates.extraCosts as unknown as Json;

      const { error: updateError } = await supabase
        .from('orders')
        .update(updateData)
        .eq('order_number', orderId)
        .select('id')
        .single();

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
    } catch (err) {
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
