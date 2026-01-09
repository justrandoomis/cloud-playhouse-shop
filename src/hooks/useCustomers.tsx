import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  province?: string;
  notes?: string;
  createdAt: Date;
}

export const useCustomers = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchCustomers = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setCustomers(
        (data || []).map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          address: c.address || undefined,
          province: c.province || undefined,
          notes: c.notes || undefined,
          createdAt: new Date(c.created_at),
        }))
      );
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const addCustomer = async (customer: Omit<Customer, 'id' | 'createdAt'>) => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .insert({
          name: customer.name,
          phone: customer.phone,
          address: customer.address,
          province: customer.province,
          notes: customer.notes,
        })
        .select()
        .single();

      if (error) throw error;

      const newCustomer: Customer = {
        id: data.id,
        name: data.name,
        phone: data.phone,
        address: data.address || undefined,
        province: data.province || undefined,
        notes: data.notes || undefined,
        createdAt: new Date(data.created_at),
      };

      setCustomers((prev) => [newCustomer, ...prev]);
      return { success: true, data: newCustomer };
    } catch (error) {
      console.error('Error adding customer:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في إضافة الزبون',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  const updateCustomer = async (id: string, updates: Partial<Customer>) => {
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          name: updates.name,
          phone: updates.phone,
          address: updates.address,
          province: updates.province,
          notes: updates.notes,
        })
        .eq('id', id);

      if (error) throw error;

      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
      );
      return { success: true };
    } catch (error) {
      console.error('Error updating customer:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في تحديث الزبون',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  const deleteCustomer = async (id: string) => {
    try {
      const { error } = await supabase.from('customers').delete().eq('id', id);

      if (error) throw error;

      setCustomers((prev) => prev.filter((c) => c.id !== id));
      return { success: true };
    } catch (error) {
      console.error('Error deleting customer:', error);
      toast({
        title: 'خطأ',
        description: 'فشل في حذف الزبون',
        variant: 'destructive',
      });
      return { success: false };
    }
  };

  return {
    customers,
    loading,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    refetch: fetchCustomers,
  };
};
