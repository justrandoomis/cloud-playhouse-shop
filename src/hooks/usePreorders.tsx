import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Preorder, PreorderStatus } from '@/types';
import { useToast } from './use-toast';

const mapRow = (r: any): Preorder => ({
  id: r.id,
  orderNumber: r.order_number,
  userId: r.user_id,
  productId: r.product_id,
  productSnapshot: r.product_snapshot || {},
  variantId: r.variant_id,
  quantity: r.quantity,
  unitPrice: Number(r.unit_price),
  deliveryPrice: Number(r.delivery_price),
  totalPrice: Number(r.total_price),
  customerName: r.customer_name,
  customerPhone: r.customer_phone,
  customerAddress: r.customer_address,
  province: r.province,
  notes: r.notes,
  adminNotes: r.admin_notes,
  status: r.status as PreorderStatus,
  createdAt: new Date(r.created_at),
  updatedAt: new Date(r.updated_at),
});

export const useUserPreorders = () => {
  const { user } = useAuth();
  const [preorders, setPreorders] = useState<Preorder[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    if (!user) { setPreorders([]); setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('preorders' as any)
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setPreorders((data || []).map(mapRow));
    setLoading(false);
  };

  useEffect(() => { fetch(); }, [user?.id]);

  const cancel = async (orderNumber: string) => {
    const { error } = await supabase.rpc('cancel_user_preorder' as any, { p_order_number: orderNumber });
    if (error) throw error;
    await fetch();
  };

  return { preorders, loading, refetch: fetch, cancel };
};

export const useAdminPreorders = () => {
  const { toast } = useToast();
  const [preorders, setPreorders] = useState<Preorder[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('preorders' as any)
      .select('*')
      .order('created_at', { ascending: false });
    if (error) toast({ title: 'خطأ', description: error.message, variant: 'destructive' });
    setPreorders((data || []).map(mapRow));
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const updateStatus = async (id: string, status: PreorderStatus, adminNotes?: string) => {
    const updates: any = { status, updated_at: new Date().toISOString() };
    if (adminNotes !== undefined) updates.admin_notes = adminNotes;
    const { error } = await supabase.from('preorders' as any).update(updates).eq('id', id);
    if (error) { toast({ title: 'خطأ', description: error.message, variant: 'destructive' }); return false; }
    setPreorders(prev => prev.map(p => p.id === id ? { ...p, status, adminNotes: adminNotes ?? p.adminNotes, updatedAt: new Date() } : p));
    return true;
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('preorders' as any).delete().eq('id', id);
    if (error) { toast({ title: 'خطأ', description: error.message, variant: 'destructive' }); return false; }
    setPreorders(prev => prev.filter(p => p.id !== id));
    return true;
  };

  return { preorders, loading, refetch: fetch, updateStatus, remove };
};

export const createPreorder = async (params: {
  productId: string;
  variantId?: string | null;
  quantity: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  province: string;
  notes?: string;
}) => {
  const { data, error } = await supabase.rpc('create_preorder' as any, {
    p_product_id: params.productId,
    p_variant_id: params.variantId || null,
    p_quantity: params.quantity,
    p_customer_name: params.customerName,
    p_customer_phone: params.customerPhone,
    p_customer_address: params.customerAddress,
    p_province: params.province,
    p_notes: params.notes || null,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return { orderNumber: row?.order_number as string, totalPrice: Number(row?.total_price) };
};
