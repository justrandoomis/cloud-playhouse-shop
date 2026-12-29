import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';

export interface SupportMessage {
  id: string;
  userId: string | null;
  userName: string | null;
  userPhone: string | null;
  message: string;
  imageUrl: string | null;
  isFromAdmin: boolean;
  isRead: boolean;
  createdAt: Date;
}

const mapDbMessageToMessage = (dbMessage: Tables<'support_messages'>): SupportMessage => ({
  id: dbMessage.id,
  userId: dbMessage.user_id,
  userName: dbMessage.user_name,
  userPhone: dbMessage.user_phone,
  message: dbMessage.message,
  imageUrl: dbMessage.image_url,
  isFromAdmin: dbMessage.is_from_admin,
  isRead: dbMessage.is_read,
  createdAt: new Date(dbMessage.created_at),
});

export const useSupportMessages = (userId?: string, isAdmin = false) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMessages = useCallback(async (signal?: AbortSignal) => {
    // Don't fetch if regular user without userId - prevents loading all messages
    if (!isAdmin && !userId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      let query = supabase
        .from('support_messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (signal) query = query.abortSignal(signal);

      // CRITICAL: Regular users MUST filter by their own userId
      if (!isAdmin) {
        query = query.eq('user_id', userId);
      }

      const { data, error: fetchError } = await query;
      if (signal?.aborted) return;
      if (fetchError) throw fetchError;

      setMessages((data || []).reverse().map(mapDbMessageToMessage));
      setError(null);
    } catch (err) {
      console.error('Error fetching support messages:', err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [userId, isAdmin]);

  const sendMessage = async (
    message: string,
    userName?: string,
    userPhone?: string,
    isAdminSender = false,
    targetUserId?: string,
    imageUrl?: string
  ) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const insertData: TablesInsert<'support_messages'> = {
        message,
        is_from_admin: isAdminSender,
        is_read: false,
      };

      if (isAdminSender && targetUserId) {
        insertData.user_id = targetUserId;
      } else if (user) {
        insertData.user_id = user.id;
      }

      if (userName) insertData.user_name = userName;
      if (userPhone) insertData.user_phone = userPhone;
      if (imageUrl) insertData.image_url = imageUrl;

      const { data, error: insertError } = await supabase
        .from('support_messages')
        .insert(insertData)
        .select()
        .single();

      if (insertError) throw insertError;

      const newMessage = mapDbMessageToMessage(data);

      // Optimistically add message
      setMessages(prev => {
        if (prev.some(m => m.id === newMessage.id)) return prev;
        return [...prev, newMessage];
      });

      // Telegram notification for user messages
      if (!isAdminSender) {
        try {
          await supabase.functions.invoke('telegram-notify', {
            body: {
              type: 'support_message',
              userName: userName || 'مستخدم',
              userPhone: userPhone || 'غير محدد',
              message,
              imageUrl,
            },
          });
        } catch (e) {
          console.error('Failed to send telegram notification:', e);
        }
      }

      return { success: true, message: newMessage };
    } catch (err) {
      console.error('Error sending message:', err);
      toast({ title: 'خطأ', description: 'فشل في إرسال الرسالة', variant: 'destructive' });
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  };

  const markAsRead = useCallback(async (messageId: string) => {
    try {
      const { error: updateError } = await supabase
        .from('support_messages')
        .update({ is_read: true })
        .eq('id', messageId);

      if (updateError) throw updateError;

      setMessages(prev =>
        prev.map(m => (m.id === messageId ? { ...m, isRead: true } : m))
      );
    } catch (err) {
      console.error('Error marking message as read:', err);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setMessages([]);
    void fetchMessages(controller.signal);
    if (!isAdmin && !userId) return;

    // Unique channel name per user/admin to avoid conflicts
    const channelName = isAdmin
      ? 'support_admin_realtime'
      : `support_user_${userId || 'none'}`;

    const channel = supabase
      .channel(channelName)
      .on<Tables<'support_messages'>>(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'support_messages',
          // For regular users, filter at subscription level too
          ...((!isAdmin && userId) ? { filter: `user_id=eq.${userId}` } : {}),
        },
        (payload) => {
          const newMessage = mapDbMessageToMessage(payload.new);
          // Double-check: regular users only see their own messages
          if (!isAdmin && newMessage.userId !== userId) return;

          setMessages(prev => {
            if (prev.some(m => m.id === newMessage.id)) return prev;
            return [...prev, newMessage];
          });
        }
      )
      .on<Tables<'support_messages'>>(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'support_messages',
          ...((!isAdmin && userId) ? { filter: `user_id=eq.${userId}` } : {}),
        },
        (payload) => {
          const updated = mapDbMessageToMessage(payload.new);
          if (!isAdmin && updated.userId !== userId) return;
          setMessages(prev =>
            prev.map(m => (m.id === updated.id ? updated : m))
          );
        }
      )
      .subscribe();

    return () => {
      controller.abort();
      void supabase.removeChannel(channel);
    };
  }, [userId, isAdmin, fetchMessages]);

  return {
    messages,
    loading,
    error,
    refetch: () => fetchMessages(),
    sendMessage,
    markAsRead,
    unreadCount: messages.filter(m => !m.isRead && m.isFromAdmin).length,
  };
};
