import { useState, useEffect, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { normalizeIraqiPhone } from '@/lib/accountPhone';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { AuthContext } from '@/hooks/useAuth';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const user = session?.user ?? null;

  useEffect(() => {
    // The initial session and later changes arrive on this same subscription.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, nextSession) => {
      setSession(nextSession);
      setIsLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  // An earlier account's role lookup must never authorize a later session.
  const role = useQuery({
    queryKey: ['admin-role', user?.id],
    enabled: !!user,
    gcTime: 0,
    retry: 1,
    queryFn: async ({ signal }) => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const redirectUrl = `${window.location.origin}/`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name: fullName },
      },
    });
    return { error: error as Error | null };
  };

  // Convert Iraqi phone to email format for auth
  const phoneToEmail = (phone: string): string => {
    const normalized = normalizeIraqiPhone(phone);
    return `${normalized}@phone.local`;
  };

  const signInWithPhone = async (phone: string, password: string) => {
    const email = phoneToEmail(phone);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    return { error: error as Error | null };
  };

  const signUpWithPhone = async (phone: string, password: string, fullName: string) => {
    const email = phoneToEmail(phone);
    const normalizedPhone = normalizeIraqiPhone(phone);
    const redirectUrl = `${window.location.origin}/`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          phone: `964${normalizedPhone}`
        },
      },
    });
    return { error, signedIn: !!data.session };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAdmin: !!user && role.isSuccess && role.data,
      checkingAdmin: !!user && role.isLoading,
      adminCheckFailed: role.isError || role.isPaused,
      retryAdminCheck: () => void role.refetch(),
      isLoading,
      signIn,
      signUp,
      signInWithPhone,
      signUpWithPhone,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
