import { useState, useEffect, useRef, useMemo } from 'react';
import {
  MessageSquare, Send, Check, CheckCheck, ImagePlus,
  Loader2, Search, ArrowRight, Phone, Headphones,
  Smile, Pin, RefreshCw, X, CircleDot,
  Inbox, MessageCircleReply
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useSupportMessages, SupportMessage } from '@/hooks/useSupportMessages';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format, isToday, isYesterday, differenceInMinutes } from 'date-fns';
import { ar } from 'date-fns/locale';

interface ConversationGroup {
  userId: string;
  userName: string | null;
  userPhone: string | null;
  messages: SupportMessage[];
  unreadCount: number;
  lastMessage: SupportMessage;
}

const quickAdminReplies = [
  { text: 'مرحباً! كيف يمكنني مساعدتك؟', emoji: '👋' },
  { text: 'تم استلام طلبك وسيتم معالجته قريباً', emoji: '✅' },
  { text: 'يرجى إرسال رقم الطلب للمتابعة', emoji: '📋' },
  { text: 'سيتم التواصل معك خلال ٢٤ ساعة', emoji: '⏰' },
  { text: 'شكراً لتواصلك معنا!', emoji: '🙏' },
  { text: 'تم حل المشكلة، هل تحتاج مساعدة أخرى؟', emoji: '🎉' },
  { text: 'المنتج متوفر حالياً', emoji: '📦' },
  { text: 'جاري التحقق من طلبك', emoji: '🔍' },
];

const Support = () => {
  const { toast } = useToast();
  const { messages, loading, sendMessage, markAsRead, refetch } = useSupportMessages(undefined, true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendTelegramNotify, setSendTelegramNotify] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all');
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [pinnedUsers, setPinnedUsers] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('pinned_support_users') || '[]')); }
    catch { return new Set(); }
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('pinned_support_users', JSON.stringify([...pinnedUsers]));
  }, [pinnedUsers]);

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

    grouped.sort((a, b) => {
      const aPinned = pinnedUsers.has(a.userId) ? 1 : 0;
      const bPinned = pinnedUsers.has(b.userId) ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      return b.lastMessage.createdAt.getTime() - a.lastMessage.createdAt.getTime();
    });
    return grouped;
  }, [messages, pinnedUsers]);

  const filteredConversations = useMemo(() => {
    let result = conversations;
    if (filterTab === 'unread') result = result.filter(c => c.unreadCount > 0);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c =>
        (c.userName || '').toLowerCase().includes(q) ||
        (c.userPhone || '').includes(q) ||
        c.messages.some(m => m.message.toLowerCase().includes(q))
      );
    }
    return result;
  }, [conversations, searchQuery, filterTab]);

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
    setShowQuickReplies(false);
    setTimeout(() => inputRef.current?.focus(), 200);
  };

  const togglePin = (userId: string) => {
    setPinnedUsers(prev => {
      const next = new Set(prev);
      next.has(userId) ? next.delete(userId) : next.add(userId);
      return next;
    });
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
      setShowQuickReplies(false);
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
    const mins = differenceInMinutes(new Date(), date);
    if (mins < 1) return 'الآن';
    if (mins < 60) return `${mins}د`;
    if (isToday(date)) return format(date, 'HH:mm');
    if (isYesterday(date)) return 'أمس';
    return format(date, 'dd/MM', { locale: ar });
  };

  const getOnlineStatus = (lastMsg: SupportMessage) => {
    const mins = differenceInMinutes(new Date(), lastMsg.createdAt);
    if (mins < 5) return { label: 'نشط', color: 'bg-emerald-500' };
    if (mins < 30) return { label: 'مؤخراً', color: 'bg-amber-400' };
    return { label: 'غير متصل', color: 'bg-muted-foreground/30' };
  };

  // ═══════════ VIEW: Chat with selected user ═══════════
  if (selectedConversation) {
    return (
      <div className="-m-4 md:-m-6 flex flex-col" style={{ height: 'calc(100vh - 8rem)' }}>
        {/* Header */}
        <div className="px-4 py-3 border-b border-border flex items-center gap-3 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => setSelectedUserId(null)}
            style={{ borderRadius: '12px' }}
          >
            <ArrowRight size={18} />
          </Button>

          <div className="relative shrink-0">
            <div className="w-10 h-10 bg-primary/10 flex items-center justify-center font-bold text-sm text-primary" style={{ borderRadius: '12px' }}>
              {getInitials(selectedConversation.userName)}
            </div>
            <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card ${getOnlineStatus(selectedConversation.lastMessage).color}`} />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-foreground text-sm truncate">{selectedConversation.userName || 'مستخدم'}</h3>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className={
                getOnlineStatus(selectedConversation.lastMessage).color === 'bg-emerald-500'
                  ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                  : ''
              }>
                {getOnlineStatus(selectedConversation.lastMessage).label}
              </span>
              {selectedConversation.userPhone && (
                <>
                  <span className="opacity-30">·</span>
                  <span dir="ltr">{selectedConversation.userPhone}</span>
                </>
              )}
              <span className="opacity-30">·</span>
              <span>{selectedConversation.messages.length} رسالة</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  style={{ borderRadius: '10px' }}
                  onClick={() => togglePin(selectedConversation.userId)}
                >
                  <Pin size={14} className={pinnedUsers.has(selectedConversation.userId) ? 'text-primary rotate-45' : 'text-muted-foreground'} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{pinnedUsers.has(selectedConversation.userId) ? 'إلغاء التثبيت' : 'تثبيت'}</TooltipContent>
            </Tooltip>

            <div className="flex items-center gap-1.5 bg-muted/40 px-2.5 py-1.5" style={{ borderRadius: '10px' }}>
              <Label htmlFor="tg-sw" className="text-[10px] text-muted-foreground cursor-pointer">تليجرام</Label>
              <Switch id="tg-sw" checked={sendTelegramNotify} onCheckedChange={setSendTelegramNotify} className="scale-[0.7]" />
            </div>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 min-h-0">
          <div className="p-4 space-y-1 max-w-3xl mx-auto">
            {selectedConversation.messages.map((msg, i) => {
              const showDate = i === 0 ||
                msg.createdAt.toDateString() !== selectedConversation.messages[i - 1].createdAt.toDateString();
              const isAdmin = msg.isFromAdmin;
              const prevMsg = i > 0 ? selectedConversation.messages[i - 1] : null;
              const nextMsg = i < selectedConversation.messages.length - 1 ? selectedConversation.messages[i + 1] : null;
              const isFirstInGroup = !prevMsg || prevMsg.isFromAdmin !== msg.isFromAdmin || showDate;
              const isLastInGroup = !nextMsg || nextMsg.isFromAdmin !== msg.isFromAdmin;

              return (
                <div key={msg.id}>
                  {showDate && (
                    <div className="flex items-center gap-3 my-5">
                      <div className="flex-1 h-px bg-border/50" />
                      <span className="text-[10px] text-muted-foreground/60 font-medium px-3 py-1 bg-muted/30" style={{ borderRadius: '8px' }}>
                        {isToday(msg.createdAt) ? 'اليوم' : isYesterday(msg.createdAt) ? 'أمس' :
                          msg.createdAt.toLocaleDateString('ar-IQ', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                      <div className="flex-1 h-px bg-border/50" />
                    </div>
                  )}
                  <div className={`flex ${isAdmin ? 'justify-start' : 'justify-end'} ${isFirstInGroup ? 'mt-3' : 'mt-0.5'}`}>
                    <div
                      className={`max-w-[70%] px-4 py-2.5 text-sm leading-relaxed ${
                        isAdmin
                          ? `bg-primary/8 text-foreground ${isFirstInGroup ? 'rounded-t-2xl' : 'rounded-t-md'} rounded-br-2xl rounded-bl-md`
                          : `bg-muted/50 text-foreground ${isFirstInGroup ? 'rounded-t-2xl' : 'rounded-t-md'} rounded-bl-2xl rounded-br-md`
                      }`}
                    >
                      {msg.imageUrl && (
                        <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                          <img src={msg.imageUrl} alt="" className="max-w-full mb-2 hover:opacity-90 transition-opacity" style={{ maxHeight: 200, borderRadius: '12px' }} />
                        </a>
                      )}
                      {msg.message && !msg.message.startsWith('📷') && (
                        <p className="whitespace-pre-wrap">{msg.message}</p>
                      )}
                      {isLastInGroup && (
                        <div className={`flex items-center gap-1 mt-1.5 text-[10px] ${isAdmin ? 'text-primary/40' : 'text-muted-foreground/40'}`}>
                          <span>{format(msg.createdAt, 'HH:mm')}</span>
                          {isAdmin && (
                            msg.isRead
                              ? <CheckCheck size={11} className="text-primary/60" />
                              : <Check size={11} />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Quick Replies */}
        {showQuickReplies && (
          <div className="border-t border-border/40 bg-muted/10 px-4 py-2.5 shrink-0">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-muted-foreground">ردود سريعة</span>
                <button onClick={() => setShowQuickReplies(false)} className="text-muted-foreground hover:text-foreground">
                  <X size={12} />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {quickAdminReplies.map((qr) => (
                  <button
                    key={qr.text}
                    onClick={() => { setReplyMessage(qr.text); setShowQuickReplies(false); inputRef.current?.focus(); }}
                    className="text-[11px] px-3 py-1.5 border border-border/50 bg-card hover:bg-primary/5 hover:border-primary/20 text-foreground transition-all"
                    style={{ borderRadius: '10px' }}
                  >
                    <span className="ml-1">{qr.emoji}</span>
                    {qr.text}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Reply Input */}
        <div className="px-4 py-3 border-t border-border shrink-0">
          <form
            onSubmit={(e) => { e.preventDefault(); handleSendReply(); }}
            className="flex gap-2 items-center max-w-3xl mx-auto"
          >
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || sending}
              className="shrink-0 h-10 w-10 text-muted-foreground hover:text-primary"
              style={{ borderRadius: '12px' }}
            >
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowQuickReplies(!showQuickReplies)}
              className="shrink-0 h-10 w-10 text-muted-foreground hover:text-primary"
              style={{ borderRadius: '12px' }}
            >
              <Smile size={16} />
            </Button>

            <Input
              ref={inputRef}
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              placeholder="اكتب ردك..."
              className="h-10 bg-muted/20 border-border/40 focus:border-primary/30 text-sm"
              style={{ borderRadius: '16px' }}
              autoComplete="off"
            />
            <Button
              type="submit"
              size="icon"
              disabled={sending || uploading || !replyMessage.trim()}
              className="shrink-0 h-10 w-10 shadow-md shadow-primary/20 disabled:shadow-none"
              style={{ borderRadius: '12px' }}
            >
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // ═══════════ VIEW: Conversations List ═══════════
  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-primary/10 flex items-center justify-center" style={{ borderRadius: '14px' }}>
            <Headphones size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">مركز الدعم</h1>
            <p className="text-xs text-muted-foreground">
              {totalUnread > 0
                ? <><span className="text-primary font-bold">{totalUnread}</span> رسالة جديدة · {conversations.length} محادثة</>
                : `${conversations.length} محادثة`
              }
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5" style={{ borderRadius: '12px' }}>
          <RefreshCw size={14} />
          تحديث
        </Button>
      </div>

      {/* Search + Filters */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم أو الهاتف أو الرسالة..."
            className="pr-9 h-10 bg-muted/20 border-border/40"
            style={{ borderRadius: '14px' }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 mb-4">
        {([
          { value: 'all' as const, label: 'الكل', count: conversations.length },
          { value: 'unread' as const, label: 'غير مقروء', count: totalUnread },
        ]).map(tab => (
          <button
            key={tab.value}
            onClick={() => setFilterTab(tab.value)}
            className={`text-xs px-4 py-2 font-medium transition-all flex items-center gap-1.5 ${
              filterTab === tab.value
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted/40 text-muted-foreground hover:bg-muted'
            }`}
            style={{ borderRadius: '10px' }}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className={`text-[10px] px-1.5 py-0.5 ${
                filterTab === tab.value ? 'bg-primary-foreground/20' : 'bg-muted'
              }`} style={{ borderRadius: '6px' }}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Conversations Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary" />
        </div>
      ) : filteredConversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <MessageSquare size={40} className="opacity-15 mb-3" />
          <p className="font-medium">{searchQuery ? 'لا توجد نتائج' : 'لا توجد محادثات'}</p>
          <p className="text-xs mt-1 opacity-60">{searchQuery ? 'جرّب كلمات مختلفة' : 'ستظهر المحادثات عند تواصل العملاء'}</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {filteredConversations.map((conv) => {
            const isPinned = pinnedUsers.has(conv.userId);
            const status = getOnlineStatus(conv.lastMessage);

            return (
              <button
                key={conv.userId}
                onClick={() => handleSelectUser(conv.userId)}
                className="w-full p-3.5 text-right transition-all hover:bg-muted/30 border border-border/40 hover:border-border bg-card/50 group"
                style={{ borderRadius: '16px' }}
              >
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <div className={`w-12 h-12 flex items-center justify-center font-bold text-sm ${
                      conv.unreadCount > 0
                        ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                        : 'bg-muted text-muted-foreground'
                    }`} style={{ borderRadius: '14px' }}>
                      {getInitials(conv.userName)}
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card ${status.color}`} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isPinned && <Pin size={10} className="text-primary shrink-0 rotate-45" />}
                        <span className={`text-sm truncate ${conv.unreadCount > 0 ? 'font-bold' : 'font-medium'} text-foreground`}>
                          {conv.userName || 'مستخدم'}
                        </span>
                        <span className={`text-[10px] shrink-0 px-1.5 py-0.5 ${
                          status.color === 'bg-emerald-500' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'
                        }`} style={{ borderRadius: '6px' }}>
                          {status.label}
                        </span>
                      </div>
                      <span className={`text-[11px] shrink-0 ${conv.unreadCount > 0 ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                        {formatTime(conv.lastMessage.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className={`text-xs truncate leading-relaxed ${conv.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                        {conv.lastMessage.isFromAdmin && <span className="text-primary ml-0.5">أنت: </span>}
                        {conv.lastMessage.imageUrl ? '📷 صورة' : conv.lastMessage.message}
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        {conv.userPhone && (
                          <span className="text-[10px] text-muted-foreground/50 hidden sm:flex items-center gap-0.5" dir="ltr">
                            <Phone size={9} />
                            {conv.userPhone}
                          </span>
                        )}
                        {conv.unreadCount > 0 && (
                          <Badge className="h-5 min-w-[20px] flex items-center justify-center p-0 px-1.5 text-[10px]">
                            {conv.unreadCount}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Support;
