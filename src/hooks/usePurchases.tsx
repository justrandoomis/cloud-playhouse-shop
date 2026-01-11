import { useState, useEffect } from 'react';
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

  const fetchPurchases = async () => {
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
  };

  useEffect(() => {
    fetchPurchases();
  }, []);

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

      // Add items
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

        // Update product stock for each item that has a product ID
        for (const item of items) {
          if (item.productId) {
            // Get current stock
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
      toast({
        title: 'خطأ',
        description: 'فشل في إضافة سجل الشراء',
        variant: 'destructive',
      });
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
      toast({
        title: 'خطأ',
        description: 'فشل في حذف سجل الشراء',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  return {
    purchases,
    loading,
    addPurchase,
    deletePurchase,
    refetch: fetchPurchases,
  };
};
