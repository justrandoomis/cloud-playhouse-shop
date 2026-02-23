import { useState, useEffect, useRef, useMemo } from 'react';
import { MessageSquare, Send, User, Clock, Check, CheckCheck, ImagePlus, Loader2, Search, ArrowRight, Phone, Users, Headphones, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useSupportMessages, SupportMessage } from '@/hooks/useSupportMessages';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface ConversationGroup {
  userId: string;
  userName: string | null;
  userPhone: string | null;
  messages: SupportMessage[];
  unreadCount: number;
  lastMessage: SupportMessage;
}

const Support = () => {
  const { toast } = useToast();
  const { messages, loading, sendMessage, markAsRead } = useSupportMessages(undefined, true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendTelegramNotify, setSendTelegramNotify] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileChat, setShowMobileChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Group messages by user_id
  const conversations = useMemo<ConversationGroup[]>(() => {
    const grouped = messages.reduce((acc, msg) => {
      if (!msg.userId) return acc;
      const existing = acc.find(c => c.userId === msg.userId);
      if (existing) {
        existing.messages.push(msg);
        if (!msg.isRead && !msg.isFromAdmin) existing.unreadCount++;
        if (msg.createdAt > existing.lastMessage.createdAt) existing.lastMessage = msg;
        if (msg.userName && !existing.userName) existing.userName = msg.userName;
        if (msg.userPhone && !existing.userPhone) existing.userPhone = msg.userPhone;
      } else {
        acc.push({
          userId: msg.userId,
          userName: msg.userName,
          userPhone: msg.userPhone,
          messages: [msg],
          unreadCount: !msg.isRead && !msg.isFromAdmin ? 1 : 0,
          lastMessage: msg,
        });
      }
      return acc;
    }, [] as ConversationGroup[]);

    grouped.sort((a, b) => b.lastMessage.createdAt.getTime() - a.lastMessage.createdAt.getTime());
    return grouped;
  }, [messages]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter(c =>
      (c.userName || '').toLowerCase().includes(q) ||
      (c.userPhone || '').includes(q) ||
      c.messages.some(m => m.message.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const selectedConversation = conversations.find(c => c.userId === selectedUserId);
  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConversation?.messages.length]);

  useEffect(() => {
    if (selectedConversation) {
      selectedConversation.messages
        .filter(m => !m.isRead && !m.isFromAdmin)
        .forEach(m => markAsRead(m.id));
    }
  }, [selectedUserId, selectedConversation?.messages.length]);

  const handleSelectUser = (userId: string) => {
    setSelectedUserId(userId);
    setShowMobileChat(true);
    setTimeout(() => inputRef.current?.focus(), 200);
  };

  const handleBackToList = () => {
    setShowMobileChat(false);
    setSelectedUserId(null);
  };

  const handleSendReply = async (imageUrl?: string) => {
    if ((!replyMessage.trim() && !imageUrl) || !selectedUserId) return;
    setSending(true);
    const result = await sendMessage(replyMessage || '📷 صورة', undefined, undefined, true, selectedUserId, imageUrl);
    if (result.success) {
      if (sendTelegramNotify && selectedConversation) {
        try {
          await supabase.functions.invoke('telegram-notify', {
            body: {
              type: 'admin_reply',
              userName: selectedConversation.userName || 'مستخدم',
              userPhone: selectedConversation.userPhone || 'غير محدد',
              message: replyMessage || 'صورة',
              imageUrl,
            },
          });
        } catch (e) {
          console.error('Failed to send telegram notification:', e);
        }
      }
      setReplyMessage('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    setSending(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'خطأ', description: 'حجم الصورة كبير جداً', variant: 'destructive' });
      return;
    }
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `support/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('images').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(fileName);
      await handleSendReply(publicUrl);
    } catch {
      toast({ title: 'خطأ', description: 'فشل في رفع الصورة', variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return '؟';
    return name.split(' ').map(w => w[0]).slice(0, 2).join('');
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    if (diff < 60000) return 'الآن';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}د`;
    if (date.toDateString() === now.toDateString()) return format(date, 'HH:mm');
    return format(date, 'dd/MM', { locale: ar });
  };

  // ─── User List Panel ───
  const UserListPanel = () => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-primary" />
            <h2 className="font-bold text-foreground">المحادثات</h2>
            {totalUnread > 0 && (
              <Badge variant="default" className="h-5 min-w-5 text-[10px] px-1.5">
                {totalUnread}
              </Badge>
            )}
          </div>
          <span className="text-xs text-muted-foreground">{conversations.length} مستخدم</span>
        </div>
        <div className="relative">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم أو الهاتف أو الرسالة..."
            className="pr-9 h-9 text-sm"
            style={{ borderRadius: '14px' }}
          />
        </div>
      </div>

      {/* Conversations */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-primary" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <MessageSquare size={40} className="mb-3 opacity-20" />
            <p className="text-sm">{searchQuery ? 'لا توجد نتائج' : 'لا توجد محادثات'}</p>
          </div>
        ) : (
          <div className="p-2 space-y-0.5">
            {filteredConversations.map((conv) => {
              const isSelected = selectedUserId === conv.userId;
              return (
                <button
                  key={conv.userId}
                  onClick={() => handleSelectUser(conv.userId)}
                  className={`w-full p-3 text-right transition-all ${
                    isSelected
                      ? 'bg-primary/10 border-primary/30'
                      : 'hover:bg-muted/40 border-transparent'
                  } border`}
                  style={{ borderRadius: '14px' }}
                >
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <div className={`w-11 h-11 flex items-center justify-center shrink-0 font-bold text-sm ${
                      conv.unreadCount > 0
                        ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                        : 'bg-muted/80 text-muted-foreground'
                    }`} style={{ borderRadius: '14px' }}>
                      {getInitials(conv.userName)}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm truncate ${conv.unreadCount > 0 ? 'font-bold text-foreground' : 'font-medium text-foreground'}`}>
                          {conv.userName || 'مستخدم'}
                        </span>
                        <span className={`text-[10px] shrink-0 ${conv.unreadCount > 0 ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
                          {formatTime(conv.lastMessage.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className={`text-xs truncate ${conv.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                          {conv.lastMessage.isFromAdmin && <span className="text-primary">أنت: </span>}
                          {conv.lastMessage.imageUrl ? '📷 صورة' : conv.lastMessage.message}
                        </p>
                        {conv.unreadCount > 0 && (
                          <Badge variant="default" className="h-5 min-w-5 flex items-center justify-center p-0 text-[10px] shrink-0 shadow-sm">
                            {conv.unreadCount}
                          </Badge>
                        )}
                      </div>
                      {conv.userPhone && (
                        <p className="text-[10px] text-muted-foreground/60 mt-0.5 flex items-center gap-0.5" dir="ltr">
                          <Phone size={8} />
                          {conv.userPhone}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );

  // ─── Chat Panel ───
  const ChatPanel = () => (
    <div className="flex flex-col h-full">
      {selectedConversation ? (
        <>
          {/* Header */}
          <div className="p-3 border-b border-border flex items-center gap-3 shrink-0 bg-card/50">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 lg:hidden shrink-0"
              onClick={handleBackToList}
              style={{ borderRadius: '12px' }}
            >
              <ArrowRight size={18} />
            </Button>

            <div className="w-10 h-10 bg-primary/10 flex items-center justify-center shrink-0 font-bold text-sm text-primary" style={{ borderRadius: '12px' }}>
              {getInitials(selectedConversation.userName)}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-foreground text-sm">{selectedConversation.userName || 'مستخدم'}</h3>
              <div className="flex items-center gap-2">
                {selectedConversation.userPhone && (
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1" dir="ltr">
                    <Phone size={10} />
                    {selectedConversation.userPhone}
                  </p>
                )}
                <span className="text-[10px] text-muted-foreground">·</span>
                <span className="text-[10px] text-muted-foreground">{selectedConversation.messages.length} رسالة</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Label htmlFor="tg-notify-chat" className="text-[10px] text-muted-foreground hidden sm:inline">تليجرام</Label>
              <Switch id="tg-notify-chat" checked={sendTelegramNotify} onCheckedChange={setSendTelegramNotify} />
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 min-h-0">
            <div className="p-4 space-y-3 max-w-2xl mx-auto">
              {selectedConversation.messages.map((msg, i) => {
                const showDate = i === 0 ||
                  msg.createdAt.toDateString() !== selectedConversation.messages[i - 1].createdAt.toDateString();

                return (
                  <div key={msg.id}>
                    {showDate && (
                      <div className="flex items-center gap-3 my-4">
                        <div className="flex-1 h-px bg-border" />
                        <span className="text-[10px] text-muted-foreground font-medium px-2">
                          {msg.createdAt.toLocaleDateString('ar-IQ', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </span>
                        <div className="flex-1 h-px bg-border" />
                      </div>
                    )}
                    <div className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'}`}>
                      <div
                        className={`max-w-[75%] px-4 py-2.5 text-sm leading-relaxed ${
                          msg.isFromAdmin
                            ? 'bg-primary/10 text-foreground rounded-t-2xl rounded-br-2xl rounded-bl-md'
                            : 'bg-muted/80 text-foreground rounded-t-2xl rounded-bl-2xl rounded-br-md'
                        }`}
                      >
                        {msg.imageUrl && (
                          <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                            <img src={msg.imageUrl} alt="صورة" className="max-w-full rounded-xl mb-2 hover:opacity-90" style={{ maxHeight: 200 }} />
                          </a>
                        )}
                        {msg.message && !msg.message.includes('صورة') && <p className="whitespace-pre-wrap">{msg.message}</p>}
                        <div className="flex items-center gap-1 mt-1.5 text-[10px] text-muted-foreground">
                          <Clock size={10} />
                          <span>{format(msg.createdAt, 'HH:mm', { locale: ar })}</span>
                          {msg.isFromAdmin && (
                            msg.isRead ? <CheckCheck size={12} className="text-primary mr-0.5" /> : <Check size={12} className="mr-0.5" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Reply Input */}
          <div className="p-3 border-t border-border shrink-0 bg-card/50">
            <form
              onSubmit={(e) => { e.preventDefault(); handleSendReply(); }}
              className="flex gap-2 max-w-2xl mx-auto"
            >
              <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || sending}
                className="shrink-0 h-10 w-10"
                style={{ borderRadius: '12px' }}
              >
                {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
              </Button>
              <Input
                ref={inputRef}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="اكتب ردك..."
                className="h-10"
                style={{ borderRadius: '20px' }}
                autoComplete="off"
              />
              <Button
                type="submit"
                size="icon"
                disabled={sending || uploading || !replyMessage.trim()}
                className="shrink-0 h-10 w-10 shadow-sm"
                style={{ borderRadius: '12px' }}
              >
                {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </Button>
            </form>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <div className="text-center space-y-4">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-muted/30 flex items-center justify-center">
              <Headphones size={36} className="opacity-20" />
            </div>
            <div>
              <p className="font-medium text-foreground/60">اختر محادثة</p>
              <p className="text-xs text-muted-foreground mt-1">اختر مستخدم من القائمة لعرض محادثته</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div
          className="p-3 bg-primary/10"
          style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
        >
          <Headphones size={24} className="text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">مركز الدعم</h1>
          <p className="text-sm text-muted-foreground">
            {totalUnread > 0
              ? `${totalUnread} رسالة جديدة · ${conversations.length} محادثة`
              : `${conversations.length} محادثة`
            }
          </p>
        </div>
      </div>

      {/* Desktop: Side-by-side layout */}
      <div className="hidden lg:grid lg:grid-cols-5 gap-4" style={{ height: 'calc(100vh - 12rem)' }}>
        <div className="lg:col-span-2 bg-card border border-border overflow-hidden" style={{ borderRadius: '20px' }}>
          <UserListPanel />
        </div>
        <div className="lg:col-span-3 bg-card border border-border overflow-hidden" style={{ borderRadius: '20px' }}>
          <ChatPanel />
        </div>
      </div>

      {/* Mobile: Toggle between list and chat */}
      <div className="lg:hidden bg-card border border-border overflow-hidden" style={{ height: 'calc(100vh - 12rem)', borderRadius: '20px' }}>
        {!showMobileChat ? (
          <UserListPanel />
        ) : (
          <ChatPanel />
        )}
      </div>
    </div>
  );
};

export default Support;
