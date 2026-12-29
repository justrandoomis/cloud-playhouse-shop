import { useState, useEffect, useCallback } from 'react';
import type { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export type ExpenseCategory = 'promotion' | 'ads' | 'other';

export interface PeriodExpense {
  id: string;
  expenseDate: string; // YYYY-MM-DD
  category: ExpenseCategory;
  description: string | null;
  amount: number;
  createdAt: Date;
}

const mapRow = (r: Tables<'period_expenses'>): PeriodExpense => ({
  id: r.id,
  expenseDate: r.expense_date,
  category: (r.category as ExpenseCategory) || 'other',
  description: r.description,
  amount: Number(r.amount) || 0,
  createdAt: new Date(r.created_at),
});

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  promotion: 'ترويج',
  ads: 'إعلانات',
  other: 'أخرى',
};

export const usePeriodExpenses = () => {
  const { toast } = useToast();
  const [expenses, setExpenses] = useState<PeriodExpense[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('period_expenses')
        .select('*')
        .order('expense_date', { ascending: false });
      if (error) throw error;
      setExpenses((data || []).map(mapRow));
    } catch (e) {
      console.error('fetch period_expenses error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const addExpense = async (payload: { expenseDate: string; category: ExpenseCategory; description?: string; amount: number; }) => {
    try {
      const { data, error } = await supabase
        .from('period_expenses')
        .insert({
          expense_date: payload.expenseDate,
          category: payload.category,
          description: payload.description?.slice(0, 200) || null,
          amount: Math.max(0, Number(payload.amount) || 0),
        })
        .select()
        .single();
      if (error) throw error;
      setExpenses(prev => [mapRow(data), ...prev]);
      toast({ title: 'تمت الإضافة', description: 'تم تسجيل المصروف' });
      return true;
    } catch (e) {
      console.error('addExpense error:', e);
      toast({ title: 'خطأ', description: 'فشل في إضافة المصروف', variant: 'destructive' });
      return false;
    }
  };

  const deleteExpense = async (id: string) => {
    try {
      const { error } = await supabase.from('period_expenses').delete().eq('id', id);
      if (error) throw error;
      setExpenses(prev => prev.filter(e => e.id !== id));
      return true;
    } catch (e) {
      console.error('deleteExpense error:', e);
      toast({ title: 'خطأ', description: 'فشل في الحذف', variant: 'destructive' });
      return false;
    }
  };

  return { expenses, loading, refetch: fetchAll, addExpense, deleteExpense };
};
