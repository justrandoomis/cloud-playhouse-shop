import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Send, Check, CheckCheck, ImagePlus,
  Loader2, Search, ArrowRight, Phone, Headphones,
  Smile, Pin, RefreshCw, X,
  MessageCircleReply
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

const quickReplies = [
  '👋 مرحباً! كيف يمكنني مساعدتك؟',
  '✅ تم استلام طلبك',
  '📋 يرجى إرسال رقم الطلب',
  '⏰ سيتم التواصل معك قريباً',
  '🙏 شكراً لتواصلك!',
  '🎉 تم حل المشكلة',
  '📦 المنتج متوفر',
  '🔍 جاري التحقق',
];

const Support = () => {
  const { toast } = useToast();
  const { messages, loading, sendMessage, markAsRead, refetch } = useSupportMessages(undefined, true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendTelegram, setSendTelegram] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [pinnedUsers, setPinnedUsers] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('pinned_support') || '[]')); }
    catch { return new Set(); }
  });
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('pinned_support', JSON.stringify([...pinnedUsers]));
  }, [pinnedUsers]);

  const conversations = useMemo<ConversationGroup[]>(() => {
    const map = new Map<string, ConversationGroup>();
    messages.forEach(msg => {
      if (!msg.userId) return;
      const conv = map.get(msg.userId);
      if (conv) {
        conv.messages.push(msg);
        if (!msg.isRead && !msg.isFromAdmin) conv.unreadCount++;
        if (msg.createdAt > conv.lastMessage.createdAt) conv.lastMessage = msg;
        if (msg.userName && !conv.userName) conv.userName = msg.userName;
        if (msg.userPhone && !conv.userPhone) conv.userPhone = msg.userPhone;
      } else {
        map.set(msg.userId, {
          userId: msg.userId,
          userName: msg.userName,
          userPhone: msg.userPhone,
          messages: [msg],
          unreadCount: !msg.isRead && !msg.isFromAdmin ? 1 : 0,
          lastMessage: msg,
        });
      }
    });
    const arr = Array.from(map.values());
    arr.sort((a, b) => {
      const ap = pinnedUsers.has(a.userId) ? 1 : 0;
      const bp = pinnedUsers.has(b.userId) ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return b.lastMessage.createdAt.getTime() - a.lastMessage.createdAt.getTime();
    });
    return arr;
  }, [messages, pinnedUsers]);

  const filtered = useMemo(() => {
    let r = conversations;
    if (showUnreadOnly) r = r.filter(c => c.unreadCount > 0);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      r = r.filter(c =>
        (c.userName || '').toLowerCase().includes(q) ||
        (c.userPhone || '').includes(q) ||
        c.messages.some(m => m.message.toLowerCase().includes(q))
      );
    }
    return r;
  }, [conversations, searchQuery, showUnreadOnly]);

  const selected = conversations.find(c => c.userId === selectedUserId);
  const totalUnread = conversations.reduce((s, c) => s + c.unreadCount, 0);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selected?.messages.length]);

  const marking = useRef(new Set<string>());
  useEffect(() => {
    selected?.messages.forEach(message => {
      if (message.isRead || message.isFromAdmin || marking.current.has(message.id)) return;
      marking.current.add(message.id);
      void markAsRead(message.id).finally(() => marking.current.delete(message.id));
    });
  }, [selected, markAsRead]);

  const initials = (n: string | null) => n ? n.split(' ').map(w => w[0]).slice(0, 2).join('') : '؟';

  const timeLabel = (d: Date) => {
    const m = differenceInMinutes(new Date(), d);
    if (m < 1) return 'الآن';
    if (m < 60) return `${m}د`;
    if (isToday(d)) return format(d, 'HH:mm');
    if (isYesterday(d)) return 'أمس';
    return format(d, 'dd/MM', { locale: ar });
  };

  const statusDot = (d: Date) => {
    const m = differenceInMinutes(new Date(), d);
    if (m < 5) return 'bg-emerald-500';
    if (m < 30) return 'bg-amber-400';
    return 'bg-muted-foreground/30';
  };

  const doSend = async (imgUrl?: string) => {
    if ((!replyMessage.trim() && !imgUrl) || !selectedUserId) return;
    setSending(true);
    const res = await sendMessage(replyMessage || '📷', undefined, undefined, true, selectedUserId, imgUrl);
    if (res.success) {
      if (sendTelegram && selected) {
        try {
          const { error } = await supabase.functions.invoke('telegram-notify', {
            body: { type: 'admin_reply', userName: selected.userName || 'مستخدم', userPhone: selected.userPhone || '', message: replyMessage || 'صورة', imageUrl: imgUrl },
          });
          if (error) throw error;
        } catch {
          toast({ title: 'تم حفظ الرد، لكن تعذّر إرسال إشعار تيليجرام' });
        }
      }
      setReplyMessage('');
      setShowQuickReplies(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    setSending(false);
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast({ title: 'خطأ', description: 'حجم الصورة كبير', variant: 'destructive' }); return; }
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const name = `support/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('images').upload(name, file);
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(name);
      await doSend(publicUrl);
    } catch { toast({ title: 'خطأ', description: 'فشل رفع الصورة', variant: 'destructive' }); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  // ══════════ CHAT VIEW ══════════
  if (selected) {
    return (
      <div className="admin-chat flex flex-col">
        {/* ── Top bar ── */}
        <div className="shrink-0 flex items-center gap-3 px-4 py-2.5 border-b border-border">
          <Button variant="ghost" size="icon" className="h-9 w-9" style={{ borderRadius: '50%' }}
            aria-label="العودة إلى المحادثات" onClick={() => setSelectedUserId(null)}>
            <ArrowRight size={18} />
          </Button>
          <div className="relative">
            <div className="w-10 h-10 bg-primary/10 flex items-center justify-center font-bold text-sm text-primary" style={{ borderRadius: '50%' }}>
              {initials(selected.userName)}
            </div>
            <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card ${statusDot(selected.lastMessage.createdAt)}`} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground truncate">{selected.userName || 'مستخدم'}</p>
            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
              {selected.userPhone && <><Phone size={8} /><span dir="ltr">{selected.userPhone}</span> · </>}
              {selected.messages.length} رسالة
            </p>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full"
                aria-label="تثبيت المحادثة"
                aria-pressed={pinnedUsers.has(selected.userId)}
                onClick={() => setPinnedUsers(previous => {
                  const next = new Set(previous);
                  if (next.has(selected.userId)) next.delete(selected.userId);
                  else next.add(selected.userId);
                  return next;
                })}>
                <Pin size={14} className={pinnedUsers.has(selected.userId) ? 'text-primary rotate-45' : 'text-muted-foreground'} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">تثبيت</TooltipContent>
          </Tooltip>
          <div className="flex items-center gap-1 bg-muted/30 px-2 py-1" style={{ borderRadius: '20px' }}>
            <Label htmlFor="tgsw" className="text-[9px] text-muted-foreground cursor-pointer">TG</Label>
            <Switch id="tgsw" checked={sendTelegram} onCheckedChange={setSendTelegram} className="scale-[0.6]" />
          </div>
        </div>

        {/* ── Messages ── */}
        <div className="flex-1 overflow-y-auto min-h-0 bg-muted/10">
          <div className="max-w-2xl mx-auto px-4 py-4 space-y-0.5">
            {selected.messages.map((msg, i) => {
              const showDate = i === 0 || msg.createdAt.toDateString() !== selected.messages[i - 1].createdAt.toDateString();
              const isAdm = msg.isFromAdmin;
              const prev = selected.messages[i - 1];
              const next = selected.messages[i + 1];
              const firstInGroup = !prev || prev.isFromAdmin !== msg.isFromAdmin || showDate;
              const lastInGroup = !next || next.isFromAdmin !== msg.isFromAdmin;

              return (
                <div key={msg.id}>
                  {showDate && (
                    <div className="flex justify-center my-4">
                      <span className="text-[10px] text-muted-foreground/60 bg-muted/40 px-3 py-1" style={{ borderRadius: '20px' }}>
                        {isToday(msg.createdAt) ? 'اليوم' : isYesterday(msg.createdAt) ? 'أمس' :
                          msg.createdAt.toLocaleDateString('ar-IQ', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                  )}
                  <div className={`flex ${isAdm ? 'justify-start' : 'justify-end'} ${firstInGroup ? 'mt-2.5' : 'mt-[2px]'}`}>
                    <div className={`max-w-[75%] px-3.5 py-2 text-[13px] leading-relaxed ${
                      isAdm
                        ? `bg-card text-foreground shadow-sm border border-border/40 ${firstInGroup ? 'rounded-tl-[4px] rounded-tr-2xl' : 'rounded-tl-[4px] rounded-tr-lg'} rounded-br-2xl rounded-bl-[4px]`
                        : `bg-primary text-primary-foreground shadow-sm shadow-primary/15 ${firstInGroup ? 'rounded-tr-[4px] rounded-tl-2xl' : 'rounded-tr-[4px] rounded-tl-lg'} rounded-bl-2xl rounded-br-[4px]`
                    }`}>
                      {msg.imageUrl && (
                        <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                          <img src={msg.imageUrl} alt="" className="max-w-full mb-1.5 hover:opacity-90 transition-opacity" style={{ maxHeight: 180, borderRadius: '10px' }} />
                        </a>
                      )}
                      {msg.message && !msg.message.startsWith('📷') && (
                        <p className="whitespace-pre-wrap">{msg.message}</p>
                      )}
                      {lastInGroup && (
                        <div className={`flex items-center gap-1 mt-1 text-[9px] ${isAdm ? 'text-muted-foreground/50' : 'text-primary-foreground/50'}`}>
                          <span>{format(msg.createdAt, 'HH:mm')}</span>
                          {isAdm && (msg.isRead ? <CheckCheck size={10} /> : <Check size={10} />)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* ── Quick replies ── */}
        {showQuickReplies && (
          <div className="shrink-0 border-t border-border/30 bg-card px-4 py-2">
            <div className="max-w-2xl mx-auto flex flex-wrap gap-1.5">
              {quickReplies.map(qr => (
                <button key={qr} onClick={() => { setReplyMessage(qr); setShowQuickReplies(false); inputRef.current?.focus(); }}
                  className="text-[11px] px-3 py-1.5 bg-muted/50 hover:bg-primary/10 text-foreground transition-colors"
                  style={{ borderRadius: '20px' }}>
                  {qr}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Input bar ── */}
        <div className="shrink-0 border-t border-border bg-card px-4 py-2.5">
          <form onSubmit={(e) => { e.preventDefault(); doSend(); }} className="max-w-2xl mx-auto flex items-center gap-2">
            <input type="file" accept="image/*" ref={fileRef} onChange={onFileChange} className="hidden" />
            <Button type="button" variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-primary"
              onClick={() => fileRef.current?.click()} disabled={uploading || sending}>
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-primary"
              onClick={() => setShowQuickReplies(!showQuickReplies)}>
              <Smile size={16} />
            </Button>
            <Input ref={inputRef} value={replyMessage} onChange={(e) => setReplyMessage(e.target.value)}
              placeholder="اكتب رسالة..." className="h-10 bg-muted/20 border-none text-sm flex-1"
              style={{ borderRadius: '24px' }} autoComplete="off" />
            <Button type="submit" size="icon" disabled={sending || uploading || !replyMessage.trim()}
              className="h-10 w-10 rounded-full shadow-md shadow-primary/20 disabled:shadow-none">
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // ══════════ CONVERSATIONS LIST VIEW ══════════
  return (
    <div className="admin-chat flex flex-col">
      {/* ── Header ── */}
      <div className="shrink-0 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-foreground">المحادثات</h1>
          <div className="flex items-center gap-2">
            {totalUnread > 0 && (
              <Badge className="h-6 px-2 text-xs">{totalUnread} جديد</Badge>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label="تحديث المحادثات" onClick={() => refetch()}>
              <RefreshCw size={14} />
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-2.5">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="بحث..." placeholder="بحث..." className="pr-9 h-10 bg-muted/30 border-none text-sm"
            style={{ borderRadius: '24px' }} />
          {searchQuery && (
            <button aria-label="مسح البحث" onClick={() => setSearchQuery('')} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex gap-2">
          <button onClick={() => setShowUnreadOnly(false)}
            className={`text-xs px-3.5 py-1.5 font-medium transition-all ${!showUnreadOnly ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}`}
            style={{ borderRadius: '20px' }}>
            الكل
          </button>
          <button onClick={() => setShowUnreadOnly(true)}
            className={`text-xs px-3.5 py-1.5 font-medium transition-all ${showUnreadOnly ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}`}
            style={{ borderRadius: '20px' }}>
            غير مقروء {totalUnread > 0 && `(${totalUnread})`}
          </button>
        </div>
      </div>

      {/* ── List ── */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={24} className="animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Headphones size={36} className="opacity-15 mb-3" />
            <p className="text-sm font-medium">{searchQuery ? 'لا توجد نتائج' : 'لا توجد محادثات'}</p>
          </div>
        ) : (
          <div className="px-2">
            {filtered.map(conv => {
              const isPinned = pinnedUsers.has(conv.userId);
              const dot = statusDot(conv.lastMessage.createdAt);

              return (
                <button key={conv.userId} onClick={() => { setSelectedUserId(conv.userId); setShowQuickReplies(false); setTimeout(() => inputRef.current?.focus(), 200); }}
                  className="w-full flex items-center gap-3 px-3 py-3 transition-colors hover:bg-muted/30 active:bg-muted/50"
                  style={{ borderRadius: '16px' }}>
                  {/* Circle avatar */}
                  <div className="relative shrink-0">
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-base ${
                      conv.unreadCount > 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}>
                      {initials(conv.userName)}
                    </div>
                    <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-[2.5px] border-card ${dot}`} />
                  </div>

                  {/* Text */}
                  <div className="flex-1 min-w-0 text-right">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1 min-w-0">
                        {isPinned && <Pin size={10} className="text-primary shrink-0 rotate-45" />}
                        <span className={`text-sm truncate ${conv.unreadCount > 0 ? 'font-bold text-foreground' : 'font-medium text-foreground'}`}>
                          {conv.userName || 'مستخدم'}
                        </span>
                      </div>
                      <span className={`text-[11px] shrink-0 ${conv.unreadCount > 0 ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
                        {timeLabel(conv.lastMessage.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className={`text-xs truncate ${conv.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                        {conv.lastMessage.isFromAdmin && <span className="text-primary/70 ml-0.5">أنت: </span>}
                        {conv.lastMessage.imageUrl ? '📷 صورة' : conv.lastMessage.message}
                      </p>
                      {conv.unreadCount > 0 && (
                        <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-bold shrink-0">
                          {conv.unreadCount}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Support;
