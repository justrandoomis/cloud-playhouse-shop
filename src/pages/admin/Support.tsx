import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MessageSquare, Send, Check, CheckCheck, ImagePlus, 
  Loader2, Search, ArrowRight, Phone, Headphones,
  Smile, Pin, RefreshCw, X, CircleDot, Hash,
  Clock, UserCircle, Inbox, MessageCircleReply
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Card, CardContent } from '@/components/ui/card';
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
  const [showMobileChat, setShowMobileChat] = useState(false);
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
  const activeNow = conversations.filter(c => differenceInMinutes(new Date(), c.lastMessage.createdAt) < 5).length;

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

  return (
    <div>
      {/* Page Header with Stats */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary/10 flex items-center justify-center" style={{ borderRadius: '16px' }}>
              <Headphones size={22} className="text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">مركز الدعم الفني</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                إدارة محادثات العملاء والرد على استفساراتهم
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-1.5"
            style={{ borderRadius: '12px' }}
          >
            <RefreshCw size={14} />
            <span className="hidden sm:inline">تحديث</span>
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card style={{ borderRadius: '14px' }} className="border-border/50">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-9 h-9 bg-primary/10 flex items-center justify-center shrink-0" style={{ borderRadius: '10px' }}>
                <MessageSquare size={16} className="text-primary" />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground leading-none">{conversations.length}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">محادثة</p>
              </div>
            </CardContent>
          </Card>
          <Card style={{ borderRadius: '14px' }} className={`border-border/50 ${totalUnread > 0 ? 'ring-1 ring-primary/20' : ''}`}>
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-9 h-9 bg-destructive/10 flex items-center justify-center shrink-0" style={{ borderRadius: '10px' }}>
                <Inbox size={16} className="text-destructive" />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground leading-none">{totalUnread}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">غير مقروء</p>
              </div>
            </CardContent>
          </Card>
          <Card style={{ borderRadius: '14px' }} className="border-border/50">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-500/10 flex items-center justify-center shrink-0" style={{ borderRadius: '10px' }}>
                <CircleDot size={16} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground leading-none">{activeNow}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">نشط الآن</p>
              </div>
            </CardContent>
          </Card>
          <Card style={{ borderRadius: '14px' }} className="border-border/50">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-9 h-9 bg-muted flex items-center justify-center shrink-0" style={{ borderRadius: '10px' }}>
                <Hash size={16} className="text-muted-foreground" />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground leading-none">{messages.length}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">رسالة</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Layout */}
      <div className="border border-border overflow-hidden" style={{ borderRadius: '20px', height: 'calc(100vh - 22rem)' }}>
        <div className="flex h-full">
          {/* ─── Sidebar: Conversation List ─── */}
          <div className={`${showMobileChat ? 'hidden lg:flex' : 'flex'} flex-col w-full lg:w-[340px] lg:min-w-[340px] border-l border-border bg-card h-full`}>
            {/* Search + Filters */}
            <div className="p-3 border-b border-border shrink-0 space-y-2.5">
              <div className="relative">
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث..."
                  className="pr-9 h-9 text-xs bg-muted/30 border-transparent focus:border-primary/30"
                  style={{ borderRadius: '10px' }}
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    <X size={12} />
                  </button>
                )}
              </div>
              <div className="flex gap-1">
                {([
                  { value: 'all' as const, label: 'الكل' },
                  { value: 'unread' as const, label: `غير مقروء${totalUnread > 0 ? ` (${totalUnread})` : ''}` },
                ] as const).map(tab => (
                  <button
                    key={tab.value}
                    onClick={() => setFilterTab(tab.value)}
                    className={`text-[11px] px-3 py-1.5 font-medium transition-all ${
                      filterTab === tab.value
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-muted/40 text-muted-foreground hover:bg-muted'
                    }`}
                    style={{ borderRadius: '8px' }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation Items */}
            <ScrollArea className="flex-1">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 size={22} className="animate-spin text-primary" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground px-4">
                  <MessageSquare size={32} className="opacity-15 mb-3" />
                  <p className="text-sm font-medium">{searchQuery ? 'لا توجد نتائج' : 'لا توجد محادثات'}</p>
                  <p className="text-[11px] text-center mt-1 opacity-60">
                    {searchQuery ? 'جرّب كلمات مختلفة' : 'ستظهر هنا عند تواصل العملاء'}
                  </p>
                </div>
              ) : (
                <div className="p-1.5">
                  {filteredConversations.map((conv) => {
                    const isSelected = selectedUserId === conv.userId;
                    const isPinned = pinnedUsers.has(conv.userId);
                    const status = getOnlineStatus(conv.lastMessage);

                    return (
                      <button
                        key={conv.userId}
                        onClick={() => handleSelectUser(conv.userId)}
                        className={`w-full p-2.5 text-right transition-all mb-0.5 ${
                          isSelected
                            ? 'bg-primary/8 border border-primary/15'
                            : 'hover:bg-muted/40 border border-transparent'
                        }`}
                        style={{ borderRadius: '12px' }}
                      >
                        <div className="flex items-center gap-2.5">
                          {/* Avatar */}
                          <div className="relative shrink-0">
                            <div className={`w-10 h-10 flex items-center justify-center font-bold text-xs ${
                              conv.unreadCount > 0
                                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                                : isSelected
                                  ? 'bg-primary/15 text-primary'
                                  : 'bg-muted text-muted-foreground'
                            }`} style={{ borderRadius: '12px' }}>
                              {getInitials(conv.userName)}
                            </div>
                            <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-card ${status.color}`} />
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1 min-w-0">
                                {isPinned && <Pin size={9} className="text-primary shrink-0 rotate-45" />}
                                <span className={`text-xs truncate ${conv.unreadCount > 0 ? 'font-bold' : 'font-medium'} text-foreground`}>
                                  {conv.userName || 'مستخدم'}
                                </span>
                              </div>
                              <span className={`text-[10px] shrink-0 ${conv.unreadCount > 0 ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                                {formatTime(conv.lastMessage.createdAt)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1 mt-0.5">
                              <p className={`text-[11px] truncate ${conv.unreadCount > 0 ? 'text-foreground' : 'text-muted-foreground'}`}>
                                {conv.lastMessage.isFromAdmin && <span className="text-primary ml-0.5">أنت: </span>}
                                {conv.lastMessage.imageUrl ? '📷 صورة' : conv.lastMessage.message}
                              </p>
                              {conv.unreadCount > 0 && (
                                <Badge className="h-4.5 min-w-[18px] flex items-center justify-center p-0 px-1 text-[9px] shrink-0">
                                  {conv.unreadCount}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* ─── Chat Panel ─── */}
          <div className={`${showMobileChat ? 'flex' : 'hidden lg:flex'} flex-col flex-1 bg-background h-full`}>
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="px-4 py-2.5 border-b border-border flex items-center gap-3 shrink-0 bg-card/80 backdrop-blur-sm">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 lg:hidden shrink-0"
                    onClick={() => { setShowMobileChat(false); setSelectedUserId(null); }}
                    style={{ borderRadius: '10px' }}
                  >
                    <ArrowRight size={16} />
                  </Button>

                  <div className="relative shrink-0">
                    <div className="w-9 h-9 bg-primary/10 flex items-center justify-center font-bold text-xs text-primary" style={{ borderRadius: '10px' }}>
                      {getInitials(selectedConversation.userName)}
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-card ${getOnlineStatus(selectedConversation.lastMessage).color}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-foreground text-sm truncate">{selectedConversation.userName || 'مستخدم'}</h3>
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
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

                  <div className="flex items-center gap-1 shrink-0">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          style={{ borderRadius: '8px' }}
                          onClick={() => togglePin(selectedConversation.userId)}
                        >
                          <Pin size={13} className={pinnedUsers.has(selectedConversation.userId) ? 'text-primary rotate-45' : 'text-muted-foreground'} />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">{pinnedUsers.has(selectedConversation.userId) ? 'إلغاء التثبيت' : 'تثبيت'}</TooltipContent>
                    </Tooltip>

                    <div className="flex items-center gap-1.5 bg-muted/40 px-2 py-1" style={{ borderRadius: '8px' }}>
                      <Label htmlFor="tg-sw" className="text-[9px] text-muted-foreground cursor-pointer">TG</Label>
                      <Switch id="tg-sw" checked={sendTelegramNotify} onCheckedChange={setSendTelegramNotify} className="scale-[0.65]" />
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 min-h-0">
                  <div className="p-4 space-y-1 max-w-2xl mx-auto">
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
                            <div className="flex items-center gap-3 my-4">
                              <div className="flex-1 h-px bg-border/50" />
                              <span className="text-[10px] text-muted-foreground/60 font-medium px-2.5 py-1 bg-muted/30" style={{ borderRadius: '6px' }}>
                                {isToday(msg.createdAt) ? 'اليوم' : isYesterday(msg.createdAt) ? 'أمس' : 
                                  msg.createdAt.toLocaleDateString('ar-IQ', { weekday: 'short', month: 'short', day: 'numeric' })}
                              </span>
                              <div className="flex-1 h-px bg-border/50" />
                            </div>
                          )}
                          <div className={`flex ${isAdmin ? 'justify-start' : 'justify-end'} ${isFirstInGroup ? 'mt-3' : 'mt-0.5'}`}>
                            <div
                              className={`max-w-[75%] px-3.5 py-2 text-sm leading-relaxed ${
                                isAdmin
                                  ? `bg-primary/8 text-foreground ${isFirstInGroup ? 'rounded-t-2xl' : 'rounded-t-md'} rounded-br-2xl rounded-bl-md`
                                  : `bg-muted/60 text-foreground ${isFirstInGroup ? 'rounded-t-2xl' : 'rounded-t-md'} rounded-bl-2xl rounded-br-md`
                              }`}
                            >
                              {msg.imageUrl && (
                                <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                                  <img src={msg.imageUrl} alt="" className="max-w-full mb-1.5 hover:opacity-90 transition-opacity" style={{ maxHeight: 180, borderRadius: '10px' }} />
                                </a>
                              )}
                              {msg.message && !msg.message.startsWith('📷') && (
                                <p className="whitespace-pre-wrap text-[13px]">{msg.message}</p>
                              )}
                              {isLastInGroup && (
                                <div className={`flex items-center gap-1 mt-1 text-[9px] ${isAdmin ? 'text-primary/40' : 'text-muted-foreground/40'}`}>
                                  <span>{format(msg.createdAt, 'HH:mm')}</span>
                                  {isAdmin && (
                                    msg.isRead 
                                      ? <CheckCheck size={10} className="text-primary/60" /> 
                                      : <Check size={10} />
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
                  <div className="border-t border-border/40 bg-muted/10 px-3 py-2 shrink-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-medium text-muted-foreground">ردود سريعة</span>
                      <button onClick={() => setShowQuickReplies(false)} className="text-muted-foreground hover:text-foreground">
                        <X size={11} />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {quickAdminReplies.map((qr) => (
                        <button
                          key={qr.text}
                          onClick={() => { setReplyMessage(qr.text); setShowQuickReplies(false); inputRef.current?.focus(); }}
                          className="text-[10px] px-2.5 py-1.5 border border-border/50 bg-card hover:bg-primary/5 hover:border-primary/20 text-foreground transition-all"
                          style={{ borderRadius: '8px' }}
                        >
                          <span className="ml-0.5">{qr.emoji}</span>
                          {qr.text}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reply Input */}
                <div className="px-3 py-2.5 border-t border-border shrink-0 bg-card">
                  <form
                    onSubmit={(e) => { e.preventDefault(); handleSendReply(); }}
                    className="flex gap-1.5 items-center max-w-2xl mx-auto"
                  >
                    <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                    
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading || sending}
                          className="shrink-0 h-9 w-9 text-muted-foreground hover:text-primary"
                          style={{ borderRadius: '10px' }}
                        >
                          {uploading ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="top">إرفاق صورة</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setShowQuickReplies(!showQuickReplies)}
                          className="shrink-0 h-9 w-9 text-muted-foreground hover:text-primary"
                          style={{ borderRadius: '10px' }}
                        >
                          <Smile size={15} />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="top">ردود سريعة</TooltipContent>
                    </Tooltip>

                    <Input
                      ref={inputRef}
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      placeholder="اكتب ردك..."
                      className="h-9 bg-muted/20 border-transparent focus:border-primary/20 focus:bg-background text-sm"
                      style={{ borderRadius: '12px' }}
                      autoComplete="off"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={sending || uploading || !replyMessage.trim()}
                      className="shrink-0 h-9 w-9 shadow-sm shadow-primary/15 disabled:shadow-none"
                      style={{ borderRadius: '10px' }}
                    >
                      {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    </Button>
                  </form>
                </div>
              </>
            ) : (
              /* Empty State */
              <div className="flex items-center justify-center h-full">
                <div className="text-center space-y-3 px-4">
                  <div className="w-16 h-16 mx-auto flex items-center justify-center bg-muted/20" style={{ borderRadius: '20px' }}>
                    <MessageCircleReply size={28} className="text-muted-foreground/20" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground/40 text-sm">اختر محادثة للبدء</p>
                    <p className="text-[11px] text-muted-foreground/40 mt-1">اختر مستخدم من القائمة لعرض محادثته</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Support;
