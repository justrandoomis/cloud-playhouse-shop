import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, User, Clock, Check, CheckCheck, ImagePlus, Loader2, Search, ArrowRight, Phone } from 'lucide-react';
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

  // Group messages by user_id
  const conversations: ConversationGroup[] = messages.reduce((acc, msg) => {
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

  conversations.sort((a, b) => b.lastMessage.createdAt.getTime() - a.lastMessage.createdAt.getTime());

  const filteredConversations = searchQuery
    ? conversations.filter(c =>
        (c.userName || '').includes(searchQuery) ||
        (c.userPhone || '').includes(searchQuery)
      )
    : conversations;

  const selectedConversation = conversations.find(c => c.userId === selectedUserId);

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
  };

  const handleBackToList = () => {
    setShowMobileChat(false);
  };

  const handleSendReply = async (imageUrl?: string) => {
    if ((!replyMessage.trim() && !imageUrl) || !selectedUserId) return;
    setSending(true);
    const result = await sendMessage(replyMessage || 'صورة', undefined, undefined, true, selectedUserId, imageUrl);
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

  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  // ─── User List Panel ───
  const UserListPanel = () => (
    <div className="flex flex-col h-full bg-card rounded-2xl border border-border overflow-hidden">
      {/* Search */}
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن مستخدم..."
            className="pr-9 rounded-xl h-9 text-sm"
          />
        </div>
      </div>

      {/* Conversations */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={24} className="animate-spin text-primary" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <MessageSquare size={40} className="mb-3 opacity-20" />
            <p className="text-sm">لا توجد محادثات</p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {filteredConversations.map((conv) => (
              <button
                key={conv.userId}
                onClick={() => handleSelectUser(conv.userId)}
                className={`w-full p-3 text-right transition-all rounded-xl ${
                  selectedUserId === conv.userId
                    ? 'bg-primary/10 border-primary/20'
                    : 'hover:bg-muted/50'
                } border border-transparent`}
              >
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    conv.unreadCount > 0 ? 'bg-primary text-primary-foreground' : 'bg-muted'
                  }`}>
                    <User size={18} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {conv.userName || 'مستخدم'}
                      </span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {format(conv.lastMessage.createdAt, 'HH:mm', { locale: ar })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-muted-foreground truncate">
                        {conv.lastMessage.isFromAdmin && <span className="text-primary">أنت: </span>}
                        {conv.lastMessage.imageUrl ? '📷 صورة' : conv.lastMessage.message}
                      </p>
                      {conv.unreadCount > 0 && (
                        <Badge variant="default" className="h-5 min-w-5 flex items-center justify-center p-0 text-[10px] shrink-0">
                          {conv.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );

  // ─── Chat Panel ───
  const ChatPanel = () => (
    <div className="flex flex-col h-full bg-card rounded-2xl border border-border overflow-hidden">
      {selectedConversation ? (
        <>
          {/* Header */}
          <div className="p-3 border-b border-border flex items-center gap-3 shrink-0">
            {/* Back button - mobile only */}
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full h-9 w-9 lg:hidden shrink-0"
              onClick={handleBackToList}
            >
              <ArrowRight size={18} />
            </Button>

            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <User size={18} className="text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-foreground text-sm">{selectedConversation.userName || 'مستخدم'}</h3>
              {selectedConversation.userPhone && (
                <p className="text-[11px] text-muted-foreground flex items-center gap-1" dir="ltr">
                  <Phone size={10} />
                  {selectedConversation.userPhone}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Label htmlFor="tg-notify" className="text-[11px] text-muted-foreground hidden sm:inline">تليجرام</Label>
              <Switch id="tg-notify" checked={sendTelegramNotify} onCheckedChange={setSendTelegramNotify} />
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-3 max-w-2xl mx-auto">
              {selectedConversation.messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[75%] px-4 py-2.5 text-sm leading-relaxed ${
                      msg.isFromAdmin
                        ? 'bg-primary/10 text-foreground rounded-t-2xl rounded-br-2xl rounded-bl-md'
                        : 'bg-muted/80 text-foreground rounded-t-2xl rounded-bl-2xl rounded-br-md'
                    }`}
                  >
                    {msg.imageUrl && (
                      <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                        <img src={msg.imageUrl} alt="صورة" className="max-w-full rounded-lg mb-2 hover:opacity-90" style={{ maxHeight: 200 }} />
                      </a>
                    )}
                    {msg.message && msg.message !== 'صورة' && msg.message !== 'صورة مرفقة' && <p>{msg.message}</p>}
                    <div className={`flex items-center gap-1 mt-1.5 text-[10px] text-muted-foreground`}>
                      <Clock size={10} />
                      <span>{format(msg.createdAt, 'HH:mm', { locale: ar })}</span>
                      {msg.isFromAdmin && (msg.isRead ? <CheckCheck size={12} className="text-primary" /> : <Check size={12} />)}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Reply Input */}
          <div className="p-3 border-t border-border shrink-0">
            <form
              onSubmit={(e) => { e.preventDefault(); handleSendReply(); }}
              className="flex gap-2"
            >
              <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || sending}
                className="rounded-full shrink-0 h-10 w-10"
              >
                {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
              </Button>
              <Input
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="اكتب ردك..."
                className="rounded-full h-10"
                autoComplete="off"
              />
              <Button
                type="submit"
                size="icon"
                disabled={sending || uploading || !replyMessage.trim()}
                className="rounded-full shrink-0 h-10 w-10"
              >
                {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </Button>
            </form>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <div className="text-center space-y-3">
            <MessageSquare size={48} className="mx-auto opacity-20" />
            <p className="text-sm">اختر محادثة من القائمة</p>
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
          <MessageSquare size={24} className="text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">رسائل الدعم</h1>
          <p className="text-sm text-muted-foreground">
            {totalUnread > 0 ? `${totalUnread} رسالة غير مقروءة` : `${conversations.length} محادثة`}
          </p>
        </div>
      </div>

      {/* Desktop: Side-by-side layout */}
      <div className="hidden lg:grid lg:grid-cols-3 gap-4" style={{ height: 'calc(100vh - 12rem)' }}>
        <div className="lg:col-span-1">
          <UserListPanel />
        </div>
        <div className="lg:col-span-2">
          <ChatPanel />
        </div>
      </div>

      {/* Mobile: Toggle between list and chat */}
      <div className="lg:hidden" style={{ height: 'calc(100vh - 12rem)' }}>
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
