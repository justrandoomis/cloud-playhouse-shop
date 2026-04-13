import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface ChatMessage {
  id: string;
  user_id: string;
  user_name: string;
  avatar_url: string | null;
  message: string | null;
  media_url: string | null;
  media_type: string | null;
  is_pinned: boolean;
  edited_at: string | null;
  created_at: string;
}

export const useGlobalChat = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchMessages = useCallback(async () => {
    const { data, error } = await supabase
      .from('global_chat_messages')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(200);

    if (!error && data) {
      setMessages(data as ChatMessage[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchMessages();

    channelRef.current = supabase
      .channel('global-chat')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'global_chat_messages' },
        (payload) => setMessages((prev) => [...prev, payload.new as ChatMessage])
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'global_chat_messages' },
        (payload) => setMessages((prev) => prev.filter((m) => m.id !== payload.old.id))
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'global_chat_messages' },
        (payload) => setMessages((prev) => prev.map((m) => m.id === payload.new.id ? payload.new as ChatMessage : m))
      )
      .subscribe();

    return () => { channelRef.current?.unsubscribe(); };
  }, [user, fetchMessages]);

  const sendMessage = async (message?: string, mediaUrl?: string, mediaType?: string) => {
    if (!user) return;
    setSending(true);
    try {
      const { data: profile } = await supabase
        .from('profiles').select('full_name, avatar_url').eq('user_id', user.id).maybeSingle();

      const { error } = await supabase.from('global_chat_messages').insert({
        user_id: user.id,
        user_name: profile?.full_name || 'مستخدم',
        avatar_url: profile?.avatar_url || null,
        message: message || null,
        media_url: mediaUrl || null,
        media_type: mediaType || null,
      });
      if (error) throw error;
    } finally {
      setSending(false);
    }
  };

  const editMessage = async (messageId: string, newText: string) => {
    await supabase.from('global_chat_messages')
      .update({ message: newText, edited_at: new Date().toISOString() })
      .eq('id', messageId);
  };

  const togglePin = async (messageId: string, pinned: boolean) => {
    await supabase.from('global_chat_messages')
      .update({ is_pinned: !pinned })
      .eq('id', messageId);
  };

  const deleteMessage = async (messageId: string) => {
    await supabase.from('global_chat_messages').delete().eq('id', messageId);
  };

  const uploadMedia = async (file: File, type: 'image' | 'video' | 'gif' | 'voice'): Promise<string | null> => {
    const fileExt = file.name.split('.').pop() || (type === 'voice' ? 'webm' : 'bin');
    const fileName = `global-chat/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const { error: uploadError } = await supabase.storage.from('images').upload(fileName, file, { cacheControl: '31536000' });
    if (uploadError) throw uploadError;
    const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(fileName);
    return publicUrl;
  };

  const pinnedMessages = messages.filter((m) => m.is_pinned);

  return { messages, pinnedMessages, loading, sending, sendMessage, editMessage, togglePin, deleteMessage, uploadMedia };
};
