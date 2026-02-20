import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

export interface AppNotification {
  id: string;
  userId: string | null;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: Date;
  createdBy: string | null;
}

const mapDbNotification = (n: any): AppNotification => ({
  id: n.id,
  userId: n.user_id,
  title: n.title,
  message: n.message,
  type: n.type,
  isRead: n.is_read,
  createdAt: new Date(n.created_at),
  createdBy: n.created_by,
});

export const useNotifications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    if (!user) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications((data || []).map(mapDbNotification));
    } catch (err: any) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
      );
    } catch (err: any) {
      console.error('Error marking notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;
    try {
      const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);
      if (unreadIds.length === 0) return;

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .in('id', unreadIds);

      if (error) throw error;
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err: any) {
      console.error('Error marking all as read:', err);
    }
  };

  const sendNotification = async (
    title: string,
    message: string,
    type: string = 'system',
    targetUserId?: string | null
  ) => {
    try {
      const insertData: any = {
        title,
        message,
        type,
        is_read: false,
        created_by: user?.id,
      };

      if (targetUserId) {
        insertData.user_id = targetUserId;
      }
      // If no targetUserId, user_id stays null = broadcast

      const { data, error } = await supabase
        .from('notifications')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      return { success: true, notification: mapDbNotification(data) };
    } catch (err: any) {
      console.error('Error sending notification:', err);
      toast({ title: 'خطأ', description: 'فشل في إرسال الإشعار', variant: 'destructive' });
      return { success: false, error: err.message };
    }
  };

  // Realtime subscription
  useEffect(() => {
    fetchNotifications();

    if (!user) return;

    const channel = supabase
      .channel('notifications_realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
        },
        (payload) => {
          const newNotif = mapDbNotification(payload.new);
          // Show if it's for this user or broadcast
          if (newNotif.userId === user.id || newNotif.userId === null) {
            setNotifications(prev => {
              const exists = prev.some(n => n.id === newNotif.id);
              if (exists) return prev;
              return [newNotif, ...prev];
            });
            // Show toast + browser notification for new notification
            if (newNotif.createdBy !== user.id) {
              toast({ title: newNotif.title, description: newNotif.message });
              // Send browser push notification
              if ('Notification' in window && Notification.permission === 'granted') {
                try {
                  new Notification(newNotif.title, {
                    body: newNotif.message,
                    icon: '/logo.png',
                    badge: '/logo.png',
                  });
                } catch (e) {
                  console.error('Browser notification failed:', e);
                }
              }
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return {
    notifications,
    loading,
    unreadCount,
    markAsRead,
    markAllAsRead,
    sendNotification,
    refetch: fetchNotifications,
  };
};
