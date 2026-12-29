import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface InvoiceItem {
  productId?: string;
  productName: string;
  quantity: number;
  price: number;
  total: number;
}

export interface ManualInvoice {
  id: string;
  invoiceNumber: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  total: number;
  notes?: string;
  createdAt: Date;
}

export const useManualInvoices = () => {
  const [invoices, setInvoices] = useState<ManualInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchInvoices = async () => {
    try {
      const { data, error } = await supabase
        .from('manual_invoices')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setInvoices(
        (data || []).map((inv) => ({
          id: inv.id,
          invoiceNumber: inv.invoice_number,
          customerId: inv.customer_id || undefined,
          customerName: inv.customer_name,
          customerPhone: inv.customer_phone || undefined,
          customerAddress: inv.customer_address || undefined,
          items: (Array.isArray(inv.items) ? inv.items : []) as unknown as InvoiceItem[],
          subtotal: Number(inv.subtotal),
          discount: Number(inv.discount),
          total: Number(inv.total),
          notes: inv.notes || undefined,
          createdAt: new Date(inv.created_at),
        }))
      );
    } catch (error) {
      console.error('Error fetching invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const generateInvoiceNumber = async (): Promise<string> => {
    const { data, error } = await supabase.rpc('generate_invoice_number');
    if (error) {
      console.error('Error generating invoice number:', error);
      return `INV-${Date.now()}`;
    }
    return data;
  };

  const addInvoice = async (
    invoice: Omit<ManualInvoice, 'id' | 'invoiceNumber' | 'createdAt'>
  ) => {
    try {
      const invoiceNumber = await generateInvoiceNumber();

      const { data, error } = await supabase
        .from('manual_invoices')
        .insert({
          invoice_number: invoiceNumber,
          customer_id: invoice.customerId || null,
          customer_name: invoice.customerName,
          customer_phone: invoice.customerPhone || null,
          customer_address: invoice.customerAddress || null,
          items: invoice.items.map(item => ({ ...item })),
          subtotal: invoice.subtotal,
          discount: invoice.discount,
          total: invoice.total,
          notes: invoice.notes || null,
        })
        .select()
        .single();

      if (error) throw error;

      await fetchInvoices();
      return { success: true, invoiceNumber };
    } catch (error) {
      console.error('Error adding invoice:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في إنشاء الفاتورة',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  const deleteInvoice = async (id: string) => {
    try {
      const { error } = await supabase
        .from('manual_invoices')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setInvoices((prev) => prev.filter((inv) => inv.id !== id));
      return { success: true };
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في حذف الفاتورة',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  return {
    invoices,
    loading,
    addInvoice,
    deleteInvoice,
    refetch: fetchInvoices,
  };
};
