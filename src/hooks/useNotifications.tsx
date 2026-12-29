import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { markBroadcastsRead, readBroadcasts } from '@/lib/notifications';
import { showBrowserNotification } from '@/lib/serviceWorker';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

type NotificationRow = Tables<'notifications'>;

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

const mapDbNotification = (n: NotificationRow, read: Set<string>): AppNotification => ({
  id: n.id,
  userId: n.user_id,
  title: n.title,
  message: n.message,
  type: n.type,
  isRead: n.user_id === null ? read.has(n.id) : n.is_read,
  createdAt: new Date(n.created_at),
  createdBy: n.created_by,
});

const prepend = (list: AppNotification[], item: AppNotification) =>
  list.some(n => n.id === item.id) ? list : [item, ...list];

export const useNotifications = (includeSent = false) => {
  const { user } = useAuth();
  const userId = user?.id;
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async (signal?: AbortSignal) => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      let query = supabase.from('notifications').select('*');
      if (!includeSent) query = query.or(`user_id.is.null,user_id.eq.${userId}`);
      if (signal) query = query.abortSignal(signal);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (signal?.aborted) return;
      if (error) throw error;
      const read = readBroadcasts(userId);
      setNotifications(data.map(row => mapDbNotification(row, read)));
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [userId, includeSent]);

  const markRead = async (items: AppNotification[]) => {
    if (!userId) return;
    const direct = items.filter(n => n.userId === userId).map(n => n.id);
    const broadcasts = items.filter(n => n.userId === null).map(n => n.id);
    markBroadcastsRead(userId, broadcasts);
    const updated = new Set(broadcasts);

    if (direct.length) {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .in('id', direct);
      if (error) console.error('Error marking notifications as read:', error);
      else direct.forEach(id => updated.add(id));
    }
    setNotifications(prev => prev.map(n => updated.has(n.id) ? { ...n, isRead: true } : n));
  };

  const sendNotification = async (
    title: string,
    message: string,
    type: string,
    targetUserId: string | null
  ) => {
    if (!userId || (targetUserId !== null && !targetUserId)) return { success: false };
    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          title: title.trim(),
          message: message.trim(),
          type,
          is_read: false,
          created_by: userId,
          user_id: targetUserId,
        })
        .select()
        .single();

      if (error) throw error;
      const notification = mapDbNotification(data, readBroadcasts(userId));
      if (includeSent) setNotifications(prev => prepend(prev, notification));
      return { success: true, notification };
    } catch (err) {
      console.error('Error sending notification:', err);
      toast({ title: 'خطأ', description: 'فشل في إرسال الإشعار', variant: 'destructive' });
      return { success: false };
    }
  };

  useEffect(() => {
    setNotifications([]);
    const controller = new AbortController();
    void fetchNotifications(controller.signal);
    if (!userId) return;

    const channel = supabase
      .channel(includeSent ? 'notifications_history' : 'notifications_realtime')
      .on<NotificationRow>(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
        },
        ({ new: row }) => {
          const recipient = row.user_id === userId || row.user_id === null;
          if (!includeSent && !recipient) return;

          const item = mapDbNotification(row, readBroadcasts(userId));
          setNotifications(prev => prepend(prev, item));
          if (recipient && item.createdBy !== userId) {
            toast({ title: item.title, description: item.message });
            void showBrowserNotification(item.title, item.message, item.id);
          }
        }
      )
      .subscribe();

    return () => {
      controller.abort();
      void supabase.removeChannel(channel);
    };
  }, [fetchNotifications, includeSent, toast, userId]);

  return {
    notifications,
    loading,
    unreadCount: notifications.filter(n => !n.isRead).length,
    markAsRead: (id: string) => markRead(notifications.filter(n => n.id === id && !n.isRead)),
    markAllAsRead: () => markRead(notifications.filter(n => !n.isRead)),
    sendNotification,
    refetch: () => fetchNotifications(),
  };
};
