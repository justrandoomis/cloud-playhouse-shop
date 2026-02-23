import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MessageSquare, Send, User, Clock, Check, CheckCheck, ImagePlus, 
  Loader2, Search, ArrowRight, Phone, Users, Headphones, Trash2,
  Filter, Star, Pin, MoreVertical, Smile, Paperclip, 
  ChevronDown, Bell, BellOff, Hash, CircleDot, Archive,
  RefreshCw, X, ChevronUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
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
  isPinned?: boolean;
}

const quickAdminReplies = [
  { text: 'مرحباً! كيف يمكنني مساعدتك؟', emoji: '👋' },
  { text: 'تم استلام طلبك وسيتم معالجته قريباً', emoji: '✅' },
  { text: 'يرجى إرسال رقم الطلب للمتابعة', emoji: '📋' },
  { text: 'سيتم التواصل معك خلال ٢٤ ساعة', emoji: '⏰' },
  { text: 'شكراً لتواصلك معنا!', emoji: '🙏' },
  { text: 'تم حل المشكلة، هل تحتاج مساعدة أخرى؟', emoji: '🎉' },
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
  const [filterTab, setFilterTab] = useState<'all' | 'unread' | 'archived'>('all');
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [pinnedUsers, setPinnedUsers] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('pinned_support_users') || '[]')); }
    catch { return new Set(); }
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Persist pinned users
  useEffect(() => {
    localStorage.setItem('pinned_support_users', JSON.stringify([...pinnedUsers]));
  }, [pinnedUsers]);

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
          isPinned: pinnedUsers.has(msg.userId),
        });
      }
      return acc;
    }, [] as ConversationGroup[]);

    // Sort: pinned first, then by last message date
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
    setShowMobileChat(true);
    setShowQuickReplies(false);
    setTimeout(() => inputRef.current?.focus(), 200);
  };

  const handleBackToList = () => {
    setShowMobileChat(false);
    setSelectedUserId(null);
  };

  const togglePin = (userId: string) => {
    setPinnedUsers(prev => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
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
    const now = new Date();
    const mins = differenceInMinutes(now, date);
    if (mins < 1) return 'الآن';
    if (mins < 60) return `${mins}د`;
    if (isToday(date)) return format(date, 'HH:mm');
    if (isYesterday(date)) return 'أمس';
    return format(date, 'dd/MM', { locale: ar });
  };

  const getOnlineStatus = (lastMsg: SupportMessage) => {
    const mins = differenceInMinutes(new Date(), lastMsg.createdAt);
    if (mins < 5) return { label: 'نشط الآن', color: 'bg-emerald-500' };
    if (mins < 30) return { label: 'متصل مؤخراً', color: 'bg-amber-500' };
    return { label: 'غير متصل', color: 'bg-muted-foreground/40' };
  };

  // ─── User List Panel ───
  const UserListPanel = () => (
    <div className="flex flex-col h-full bg-card">
      {/* Header */}
      <div className="p-4 border-b border-border shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-primary/10 flex items-center justify-center" style={{ borderRadius: '12px' }}>
              <MessageSquare size={17} className="text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-foreground text-sm">المحادثات</h2>
              <span className="text-[10px] text-muted-foreground">{conversations.length} محادثة</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {totalUnread > 0 && (
              <Badge className="h-6 px-2.5 text-xs font-bold shadow-sm shadow-primary/20">
                {totalUnread}
              </Badge>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" style={{ borderRadius: '10px' }} onClick={() => refetch()}>
                  <RefreshCw size={14} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>تحديث</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم، الهاتف، أو الرسالة..."
            className="pr-9 h-9 text-sm bg-muted/30 border-transparent focus:border-primary/30 focus:bg-background"
            style={{ borderRadius: '12px' }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1.5">
          {[
            { value: 'all' as const, label: 'الكل', count: conversations.length },
            { value: 'unread' as const, label: 'غير مقروء', count: totalUnread },
          ].map(tab => (
            <button
              key={tab.value}
              onClick={() => setFilterTab(tab.value)}
              className={`text-xs px-3 py-1.5 transition-all flex items-center gap-1.5 ${
                filterTab === tab.value
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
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
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-primary" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <div className="w-16 h-16 mb-3 bg-muted/30 flex items-center justify-center" style={{ borderRadius: '20px' }}>
              <MessageSquare size={28} className="opacity-20" />
            </div>
            <p className="text-sm font-medium">{searchQuery ? 'لا توجد نتائج' : 'لا توجد محادثات'}</p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              {searchQuery ? 'جرّب كلمات بحث مختلفة' : 'ستظهر المحادثات هنا عند تواصل المستخدمين'}
            </p>
          </div>
        ) : (
          <div className="p-1.5 space-y-0.5">
            {filteredConversations.map((conv) => {
              const isSelected = selectedUserId === conv.userId;
              const isPinned = pinnedUsers.has(conv.userId);
              const status = getOnlineStatus(conv.lastMessage);

              return (
                <button
                  key={conv.userId}
                  onClick={() => handleSelectUser(conv.userId)}
                  className={`w-full p-3 text-right transition-all group relative ${
                    isSelected
                      ? 'bg-primary/8 border-primary/20'
                      : 'hover:bg-muted/30 border-transparent'
                  } border`}
                  style={{ borderRadius: '14px' }}
                >
                  {/* Pin indicator */}
                  {isPinned && (
                    <div className="absolute top-1.5 left-1.5">
                      <Pin size={10} className="text-primary/60 rotate-45" />
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    {/* Avatar with status */}
                    <div className="relative shrink-0">
                      <div className={`w-11 h-11 flex items-center justify-center font-bold text-sm transition-all ${
                        conv.unreadCount > 0
                          ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                          : isSelected
                            ? 'bg-primary/15 text-primary'
                            : 'bg-muted/60 text-muted-foreground'
                      }`} style={{ borderRadius: '14px' }}>
                        {getInitials(conv.userName)}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card ${status.color}`} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm truncate ${conv.unreadCount > 0 ? 'font-bold text-foreground' : 'font-medium text-foreground'}`}>
                          {conv.userName || 'مستخدم'}
                        </span>
                        <span className={`text-[10px] shrink-0 ${conv.unreadCount > 0 ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                          {formatTime(conv.lastMessage.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className={`text-xs truncate leading-relaxed ${conv.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                          {conv.lastMessage.isFromAdmin && <span className="text-primary ml-0.5">أنت: </span>}
                          {conv.lastMessage.imageUrl ? '📷 صورة' : conv.lastMessage.message}
                        </p>
                        {conv.unreadCount > 0 && (
                          <Badge className="h-5 min-w-5 flex items-center justify-center p-0 text-[10px] shrink-0 shadow-sm shadow-primary/20">
                            {conv.unreadCount}
                          </Badge>
                        )}
                      </div>
                      {conv.userPhone && (
                        <p className="text-[10px] text-muted-foreground/50 mt-0.5 flex items-center gap-0.5" dir="ltr">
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
    <div className="flex flex-col h-full bg-card">
      {selectedConversation ? (
        <>
          {/* Chat Header */}
          <div className="px-4 py-3 border-b border-border flex items-center gap-3 shrink-0 bg-card">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 lg:hidden shrink-0"
              onClick={handleBackToList}
              style={{ borderRadius: '12px' }}
            >
              <ArrowRight size={18} />
            </Button>

            <div className="relative">
              <div className="w-10 h-10 bg-primary/10 flex items-center justify-center shrink-0 font-bold text-sm text-primary" style={{ borderRadius: '12px' }}>
                {getInitials(selectedConversation.userName)}
              </div>
              <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card ${getOnlineStatus(selectedConversation.lastMessage).color}`} />
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-foreground text-sm">{selectedConversation.userName || 'مستخدم'}</h3>
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className={`font-medium ${
                  getOnlineStatus(selectedConversation.lastMessage).color === 'bg-emerald-500' 
                    ? 'text-emerald-600 dark:text-emerald-400' 
                    : 'text-muted-foreground'
                }`}>
                  {getOnlineStatus(selectedConversation.lastMessage).label}
                </span>
                {selectedConversation.userPhone && (
                  <>
                    <span className="text-muted-foreground/40">·</span>
                    <span className="text-muted-foreground" dir="ltr">{selectedConversation.userPhone}</span>
                  </>
                )}
                <span className="text-muted-foreground/40">·</span>
                <span className="text-muted-foreground">{selectedConversation.messages.length} رسالة</span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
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
                <TooltipContent>{pinnedUsers.has(selectedConversation.userId) ? 'إلغاء التثبيت' : 'تثبيت المحادثة'}</TooltipContent>
              </Tooltip>

              <div className="flex items-center gap-1.5 border border-border px-2 py-1" style={{ borderRadius: '10px' }}>
                <Label htmlFor="tg-switch" className="text-[10px] text-muted-foreground cursor-pointer">تليجرام</Label>
                <Switch id="tg-switch" checked={sendTelegramNotify} onCheckedChange={setSendTelegramNotify} className="scale-75" />
              </div>
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 min-h-0">
            <div className="p-4 space-y-2 max-w-2xl mx-auto">
              {selectedConversation.messages.map((msg, i) => {
                const showDate = i === 0 ||
                  msg.createdAt.toDateString() !== selectedConversation.messages[i - 1].createdAt.toDateString();
                const isAdmin = msg.isFromAdmin;
                
                // Group sequential messages from same sender
                const prevMsg = i > 0 ? selectedConversation.messages[i - 1] : null;
                const nextMsg = i < selectedConversation.messages.length - 1 ? selectedConversation.messages[i + 1] : null;
                const isFirstInGroup = !prevMsg || prevMsg.isFromAdmin !== msg.isFromAdmin || showDate;
                const isLastInGroup = !nextMsg || nextMsg.isFromAdmin !== msg.isFromAdmin;

                return (
                  <div key={msg.id}>
                    {showDate && (
                      <div className="flex items-center gap-3 my-5">
                        <div className="flex-1 h-px bg-border/60" />
                        <span className="text-[10px] text-muted-foreground/70 font-medium px-3 py-1 bg-muted/30" style={{ borderRadius: '8px' }}>
                          {isToday(msg.createdAt) ? 'اليوم' : isYesterday(msg.createdAt) ? 'أمس' : 
                            msg.createdAt.toLocaleDateString('ar-IQ', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </span>
                        <div className="flex-1 h-px bg-border/60" />
                      </div>
                    )}
                    <div className={`flex ${isAdmin ? 'justify-start' : 'justify-end'} ${isFirstInGroup ? 'mt-3' : 'mt-0.5'}`}>
                      <div
                        className={`max-w-[75%] px-4 py-2.5 text-sm leading-relaxed transition-colors ${
                          isAdmin
                            ? `bg-primary/8 text-foreground ${isFirstInGroup ? 'rounded-t-2xl' : 'rounded-t-md'} rounded-br-2xl ${isLastInGroup ? 'rounded-bl-md' : 'rounded-bl-md'}`
                            : `bg-muted/60 text-foreground ${isFirstInGroup ? 'rounded-t-2xl' : 'rounded-t-md'} rounded-bl-2xl ${isLastInGroup ? 'rounded-br-md' : 'rounded-br-md'}`
                        }`}
                      >
                        {msg.imageUrl && (
                          <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                            <img src={msg.imageUrl} alt="صورة" className="max-w-full mb-2 hover:opacity-90 transition-opacity" style={{ maxHeight: 200, borderRadius: '12px' }} />
                          </a>
                        )}
                        {msg.message && !msg.message.startsWith('📷') && (
                          <p className="whitespace-pre-wrap">{msg.message}</p>
                        )}
                        {isLastInGroup && (
                          <div className={`flex items-center gap-1 mt-1.5 text-[10px] ${isAdmin ? 'text-primary/50' : 'text-muted-foreground/50'}`}>
                            <span>{format(msg.createdAt, 'HH:mm')}</span>
                            {isAdmin && (
                              msg.isRead 
                                ? <CheckCheck size={12} className="text-primary" /> 
                                : <Check size={12} />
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
            <div className="border-t border-border/40 bg-muted/20 px-4 py-2.5 shrink-0">
              <div className="max-w-2xl mx-auto">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-medium text-muted-foreground">ردود سريعة</span>
                  <button onClick={() => setShowQuickReplies(false)} className="text-muted-foreground hover:text-foreground">
                    <X size={12} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickAdminReplies.map((qr) => (
                    <button
                      key={qr.text}
                      onClick={() => { setReplyMessage(qr.text); setShowQuickReplies(false); inputRef.current?.focus(); }}
                      className="text-[11px] px-3 py-1.5 border border-border/60 bg-background hover:bg-primary/5 hover:border-primary/30 text-foreground transition-all"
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
          <div className="px-4 py-3 border-t border-border shrink-0 bg-card">
            <form
              onSubmit={(e) => { e.preventDefault(); handleSendReply(); }}
              className="flex gap-2 items-center max-w-2xl mx-auto"
            >
              <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
              
              <div className="flex items-center gap-0.5">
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
                      {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>إرفاق صورة</TooltipContent>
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
                      <Smile size={16} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>ردود سريعة</TooltipContent>
                </Tooltip>
              </div>

              <Input
                ref={inputRef}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="اكتب ردك..."
                className="h-10 bg-muted/20 border-transparent focus:border-primary/30 focus:bg-background"
                style={{ borderRadius: '14px' }}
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
        </>
      ) : (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <div className="text-center space-y-4">
            <div className="w-20 h-20 mx-auto flex items-center justify-center bg-muted/20" style={{ borderRadius: '24px' }}>
              <Headphones size={36} className="opacity-15" />
            </div>
            <div>
              <p className="font-semibold text-foreground/50">اختر محادثة</p>
              <p className="text-xs text-muted-foreground/60 mt-1">اختر مستخدم من القائمة لعرض محادثته والرد عليه</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary/10" style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}>
            <Headphones size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">مركز الدعم</h1>
            <p className="text-sm text-muted-foreground">
              {totalUnread > 0
                ? <><span className="text-primary font-bold">{totalUnread}</span> رسالة جديدة · {conversations.length} محادثة</>
                : `${conversations.length} محادثة`
              }
            </p>
          </div>
        </div>

        {/* Summary badges */}
        <div className="hidden sm:flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3 py-1.5" style={{ borderRadius: '10px' }}>
            <CircleDot size={10} />
            {conversations.filter(c => getOnlineStatus(c.lastMessage).color === 'bg-emerald-500').length} نشط
          </div>
          <div className="flex items-center gap-1.5 text-xs bg-muted/50 text-muted-foreground px-3 py-1.5" style={{ borderRadius: '10px' }}>
            <Hash size={10} />
            {messages.length} رسالة
          </div>
        </div>
      </div>

      {/* Desktop: Side-by-side layout */}
      <div className="hidden lg:grid lg:grid-cols-5 gap-4" style={{ height: 'calc(100vh - 13rem)' }}>
        <div className="lg:col-span-2 border border-border overflow-hidden" style={{ borderRadius: '20px' }}>
          <UserListPanel />
        </div>
        <div className="lg:col-span-3 border border-border overflow-hidden" style={{ borderRadius: '20px' }}>
          <ChatPanel />
        </div>
      </div>

      {/* Mobile: Toggle between list and chat */}
      <div className="lg:hidden border border-border overflow-hidden" style={{ height: 'calc(100vh - 13rem)', borderRadius: '20px' }}>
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
