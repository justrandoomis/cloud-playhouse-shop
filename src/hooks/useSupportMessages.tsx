import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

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

const mapDbMessageToMessage = (dbMessage: any): SupportMessage => ({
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

  const fetchMessages = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('support_messages')
        .select('*')
        .order('created_at', { ascending: true });

      // For regular users, ALWAYS filter by their userId
      // For admins, fetch all messages (no filter)
      if (!isAdmin && userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      setMessages((data || []).map(mapDbMessageToMessage));
      setError(null);
    } catch (err: any) {
      console.error('Error fetching support messages:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (message: string, userName?: string, userPhone?: string, isAdmin = false, targetUserId?: string, imageUrl?: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const insertData: any = {
        message,
        is_from_admin: isAdmin,
        is_read: false,
      };

      if (isAdmin && targetUserId) {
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

      // Send Telegram notification for user messages
      if (!isAdmin) {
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
    } catch (err: any) {
      console.error('Error sending message:', err);
      toast({ title: 'خطأ', description: 'فشل في إرسال الرسالة', variant: 'destructive' });
      return { success: false, error: err.message };
    }
  };

  const markAsRead = async (messageId: string) => {
    try {
      const { error: updateError } = await supabase
        .from('support_messages')
        .update({ is_read: true })
        .eq('id', messageId);

      if (updateError) throw updateError;

      setMessages(prev => prev.map(m => 
        m.id === messageId ? { ...m, isRead: true } : m
      ));
    } catch (err: any) {
      console.error('Error marking message as read:', err);
    }
  };

  // Set up realtime subscription
  useEffect(() => {
    fetchMessages();

    const channel = supabase
      .channel('support_messages_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'support_messages',
        },
        (payload) => {
          const newMessage = mapDbMessageToMessage(payload.new);
          // For regular users: only show their own messages
          // For admins: show all messages
          if (isAdmin || newMessage.userId === userId) {
            setMessages(prev => {
              const exists = prev.some(m => m.id === newMessage.id);
              if (exists) return prev;
              return [...prev, newMessage];
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, isAdmin]);

  return { 
    messages, 
    loading, 
    error, 
    refetch: fetchMessages, 
    sendMessage,
    markAsRead,
    unreadCount: messages.filter(m => !m.isRead && m.isFromAdmin).length,
  };
};
