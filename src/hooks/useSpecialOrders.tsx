import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type SpecialOrderStatus =
  | 'new'
  | 'processing'
  | 'ordered_from_supplier'
  | 'received_from_supplier'
  | 'ready_for_delivery'
  | 'delivered'
  | 'cancelled';

export const SPECIAL_ORDER_STATUS_LABELS: Record<SpecialOrderStatus, string> = {
  new: 'جديد',
  processing: 'قيد المعالجة',
  ordered_from_supplier: 'تم الطلب من المورد',
  received_from_supplier: 'مستلم من المورد',
  ready_for_delivery: 'جاهز للتسليم',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export const SPECIAL_ORDER_STATUS_COLORS: Record<SpecialOrderStatus, string> = {
  new: 'bg-blue-500/20 text-blue-500',
  processing: 'bg-yellow-500/20 text-yellow-600',
  ordered_from_supplier: 'bg-purple-500/20 text-purple-500',
  received_from_supplier: 'bg-indigo-500/20 text-indigo-500',
  ready_for_delivery: 'bg-cyan-500/20 text-cyan-600',
  delivered: 'bg-green-500/20 text-green-600',
  cancelled: 'bg-red-500/20 text-red-500',
};

export interface SpecialOrder {
  id: string;
  orderNumber: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  orderDate: Date;
  expectedDeliveryDate?: Date;
  status: SpecialOrderStatus;
  estimatedValue: number;
  advancePayment: number;
  referenceLink?: string;
  description?: string;
  notes?: string;
  createdAt: Date;
}

export const useSpecialOrders = () => {
  const [orders, setOrders] = useState<SpecialOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('special_orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setOrders(
        (data || []).map((o) => ({
          id: o.id,
          orderNumber: o.order_number,
          customerId: o.customer_id || undefined,
          customerName: o.customer_name,
          customerPhone: o.customer_phone,
          orderDate: new Date(o.order_date),
          expectedDeliveryDate: o.expected_delivery_date
            ? new Date(o.expected_delivery_date)
            : undefined,
          status: o.status as SpecialOrderStatus,
          estimatedValue: Number(o.estimated_value),
          advancePayment: Number(o.advance_payment),
          referenceLink: o.reference_link || undefined,
          description: o.description || undefined,
          notes: o.notes || undefined,
          createdAt: new Date(o.created_at),
        }))
      );
    } catch (error) {
      console.error('Error fetching special orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const generateOrderNumber = async (): Promise<string> => {
    const { data, error } = await supabase.rpc('generate_special_order_number');
    if (error) {
      console.error('Error generating order number:', error);
      return `SO-${Date.now()}`;
    }
    return data;
  };

  const addOrder = async (
    order: Omit<SpecialOrder, 'id' | 'orderNumber' | 'createdAt'>
  ) => {
    try {
      const orderNumber = await generateOrderNumber();

      const { data, error } = await supabase
        .from('special_orders')
        .insert({
          order_number: orderNumber,
          customer_id: order.customerId || null,
          customer_name: order.customerName,
          customer_phone: order.customerPhone,
          order_date: order.orderDate.toISOString().split('T')[0],
          expected_delivery_date: order.expectedDeliveryDate
            ? order.expectedDeliveryDate.toISOString().split('T')[0]
            : null,
          status: order.status,
          estimated_value: order.estimatedValue,
          advance_payment: order.advancePayment,
          reference_link: order.referenceLink || null,
          description: order.description || null,
          notes: order.notes || null,
        })
        .select()
        .single();

      if (error) throw error;

      await fetchOrders();
      return { success: true, orderNumber };
    } catch (error) {
      console.error('Error adding special order:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في إضافة الطلب الخاص',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  const updateOrder = async (id: string, updates: Partial<SpecialOrder>) => {
    try {
      const { error } = await supabase
        .from('special_orders')
        .update({
          customer_id: updates.customerId || null,
          customer_name: updates.customerName,
          customer_phone: updates.customerPhone,
          expected_delivery_date: updates.expectedDeliveryDate
            ? updates.expectedDeliveryDate.toISOString().split('T')[0]
            : null,
          status: updates.status,
          estimated_value: updates.estimatedValue,
          advance_payment: updates.advancePayment,
          reference_link: updates.referenceLink || null,
          description: updates.description || null,
          notes: updates.notes || null,
        })
        .eq('id', id);

      if (error) throw error;

      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, ...updates } : o))
      );
      return { success: true };
    } catch (error) {
      console.error('Error updating special order:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في تحديث الطلب الخاص',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  const deleteOrder = async (id: string) => {
    try {
      const { error } = await supabase
        .from('special_orders')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setOrders((prev) => prev.filter((o) => o.id !== id));
      return { success: true };
    } catch (error) {
      console.error('Error deleting special order:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في حذف الطلب الخاص',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  return {
    orders,
    loading,
    addOrder,
    updateOrder,
    deleteOrder,
    refetch: fetchOrders,
  };
};
