import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface RegisteredUser {
  id: string;
  userId: string;
  fullName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: Date;
}

export const useRegisteredUsers = () => {
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setUsers((data || []).map(u => ({
        id: u.id,
        userId: u.user_id,
        fullName: u.full_name,
        phone: u.phone,
        avatarUrl: u.avatar_url,
        createdAt: new Date(u.created_at),
      })));
      setError(null);
    } catch (err) {
      console.error('Error fetching registered users:', err);
      setError(err instanceof Error ? err.message : 'تعذر تحميل حسابات المستخدمين');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return { users, loading, error, refetch: fetchUsers };
};
