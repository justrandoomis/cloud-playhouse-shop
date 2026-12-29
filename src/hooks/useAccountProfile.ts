import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';
import { useLanguage } from '@/context/LanguageContext';

const columns = 'full_name, phone, avatar_url';

export const useAccountProfile = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const client = useQueryClient();
  const queryKey = ['account-profile', user?.id];

  const profile = useQuery({
    queryKey,
    enabled: !!user,
    retry: 1,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      if (!user) return null;
      const { data, error } = await supabase.from('profiles')
        .select(columns).eq('user_id', user.id).abortSignal(signal).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const saveName = useMutation({
    networkMode: 'always',
    mutationFn: async (name: string) => {
      if (!user || !name.trim()) throw new Error('Missing user or name');
      const { data, error } = await supabase.from('profiles')
        .upsert({ user_id: user.id, full_name: name.trim() }, { onConflict: 'user_id' })
        .select(columns).single();
      if (error) throw error;
      return data;
    },
    onSuccess: async data => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, data);
      toast({ title: t('dataSaved') });
    },
    onError: () => toast({ title: t('accountRequestFailed'), variant: 'destructive' }),
  });

  return { profile, saveName };
};
