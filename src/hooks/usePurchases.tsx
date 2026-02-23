import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface PurchaseItem {
  id: string;
  productId?: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface Purchase {
  id: string;
  supplierName: string;
  purchaseDate: Date;
  totalAmount: number;
  notes?: string;
  items: PurchaseItem[];
  createdAt: Date;
}

export const usePurchases = () => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchPurchases = useCallback(async () => {
    try {
      const { data: purchasesData, error: purchasesError } = await supabase
        .from('purchases')
        .select('*')
        .order('purchase_date', { ascending: false });

      if (purchasesError) throw purchasesError;

      const purchasesWithItems: Purchase[] = [];

      for (const p of purchasesData || []) {
        const { data: itemsData } = await supabase
          .from('purchase_items')
          .select('*')
          .eq('purchase_id', p.id);

        purchasesWithItems.push({
          id: p.id,
          supplierName: p.supplier_name,
          purchaseDate: new Date(p.purchase_date),
          totalAmount: Number(p.total_amount),
          notes: p.notes || undefined,
          items: (itemsData || []).map((item) => ({
            id: item.id,
            productId: item.product_id || undefined,
            productName: item.product_name,
            quantity: item.quantity,
            unitCost: Number(item.unit_cost),
            totalCost: Number(item.total_cost),
          })),
          createdAt: new Date(p.created_at),
        });
      }

      setPurchases(purchasesWithItems);
    } catch (error) {
      console.error('Error fetching purchases:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

  const addPurchase = async (
    purchase: Omit<Purchase, 'id' | 'createdAt' | 'items'>,
    items: Omit<PurchaseItem, 'id'>[]
  ) => {
    try {
      const { data, error } = await supabase
        .from('purchases')
        .insert({
          supplier_name: purchase.supplierName,
          purchase_date: purchase.purchaseDate.toISOString().split('T')[0],
          total_amount: purchase.totalAmount,
          notes: purchase.notes,
        })
        .select()
        .single();

      if (error) throw error;

      if (items.length > 0) {
        const { error: itemsError } = await supabase
          .from('purchase_items')
          .insert(
            items.map((item) => ({
              purchase_id: data.id,
              product_id: item.productId || null,
              product_name: item.productName,
              quantity: item.quantity,
              unit_cost: item.unitCost,
              total_cost: item.totalCost,
            }))
          );

        if (itemsError) throw itemsError;

        // Update product stock
        for (const item of items) {
          if (item.productId) {
            const { data: productData } = await supabase
              .from('products')
              .select('stock')
              .eq('id', item.productId)
              .single();

            if (productData) {
              const newStock = (productData.stock || 0) + item.quantity;
              await supabase
                .from('products')
                .update({ stock: newStock })
                .eq('id', item.productId);
            }
          }
        }
      }

      await fetchPurchases();
      return { success: true };
    } catch (error) {
      console.error('Error adding purchase:', error);
      toast({ title: 'خطأ', description: 'فشل في إضافة سجل الشراء', variant: 'destructive' });
      return { success: false };
    }
  };

  const updatePurchase = async (
    id: string,
    purchase: Omit<Purchase, 'id' | 'createdAt' | 'items'>,
    items: Omit<PurchaseItem, 'id'>[]
  ) => {
    try {
      // Update purchase header
      const { error } = await supabase
        .from('purchases')
        .update({
          supplier_name: purchase.supplierName,
          purchase_date: purchase.purchaseDate.toISOString().split('T')[0],
          total_amount: purchase.totalAmount,
          notes: purchase.notes,
        })
        .eq('id', id);

      if (error) throw error;

      // Get old items to reverse stock changes
      const { data: oldItems } = await supabase
        .from('purchase_items')
        .select('*')
        .eq('purchase_id', id);

      // Reverse old stock changes
      for (const oldItem of oldItems || []) {
        if (oldItem.product_id) {
          const { data: productData } = await supabase
            .from('products')
            .select('stock')
            .eq('id', oldItem.product_id)
            .single();

          if (productData) {
            const newStock = Math.max(0, (productData.stock || 0) - oldItem.quantity);
            await supabase
              .from('products')
              .update({ stock: newStock })
              .eq('id', oldItem.product_id);
          }
        }
      }

      // Delete old items
      await supabase.from('purchase_items').delete().eq('purchase_id', id);

      // Insert new items
      if (items.length > 0) {
        const { error: itemsError } = await supabase
          .from('purchase_items')
          .insert(
            items.map((item) => ({
              purchase_id: id,
              product_id: item.productId || null,
              product_name: item.productName,
              quantity: item.quantity,
              unit_cost: item.unitCost,
              total_cost: item.totalCost,
            }))
          );

        if (itemsError) throw itemsError;

        // Apply new stock changes
        for (const item of items) {
          if (item.productId) {
            const { data: productData } = await supabase
              .from('products')
              .select('stock')
              .eq('id', item.productId)
              .single();

            if (productData) {
              const newStock = (productData.stock || 0) + item.quantity;
              await supabase
                .from('products')
                .update({ stock: newStock })
                .eq('id', item.productId);
            }
          }
        }
      }

      await fetchPurchases();
      return { success: true };
    } catch (error) {
      console.error('Error updating purchase:', error);
      toast({ title: 'خطأ', description: 'فشل في تحديث سجل الشراء', variant: 'destructive' });
      return { success: false };
    }
  };

  const deletePurchase = async (id: string) => {
    try {
      const { error } = await supabase.from('purchases').delete().eq('id', id);
      if (error) throw error;
      setPurchases((prev) => prev.filter((p) => p.id !== id));
      return { success: true };
    } catch (error) {
      console.error('Error deleting purchase:', error);
      toast({ title: 'خطأ', description: 'فشل في حذف سجل الشراء', variant: 'destructive' });
      return { success: false };
    }
  };

  return {
    purchases,
    loading,
    addPurchase,
    updatePurchase,
    deletePurchase,
    refetch: fetchPurchases,
  };
};
