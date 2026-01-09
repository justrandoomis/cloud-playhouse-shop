import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, User, Phone, Clock, Check, CheckCheck, ImagePlus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  userId: string | null;
  userName: string | null;
  userPhone: string | null;
  messages: SupportMessage[];
  unreadCount: number;
  lastMessage: SupportMessage;
}

const Support = () => {
  const { toast } = useToast();
  const { messages, loading, sendMessage, markAsRead } = useSupportMessages();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendTelegramNotify, setSendTelegramNotify] = useState(false);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Group messages by user
  const conversations: ConversationGroup[] = messages.reduce((acc, msg) => {
    const existing = acc.find(c => c.userId === msg.userId);
    if (existing) {
      existing.messages.push(msg);
      if (!msg.isRead && !msg.isFromAdmin) {
        existing.unreadCount++;
      }
      if (msg.createdAt > existing.lastMessage.createdAt) {
        existing.lastMessage = msg;
      }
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

  // Sort by last message date
  conversations.sort((a, b) => b.lastMessage.createdAt.getTime() - a.lastMessage.createdAt.getTime());

  const selectedConversation = conversations.find(c => c.userId === selectedUserId);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConversation?.messages]);

  // Mark messages as read when conversation is selected
  useEffect(() => {
    if (selectedConversation) {
      selectedConversation.messages
        .filter(m => !m.isRead && !m.isFromAdmin)
        .forEach(m => markAsRead(m.id));
    }
  }, [selectedUserId, selectedConversation?.messages.length]);

  const handleSendReply = async (imageUrl?: string) => {
    if ((!replyMessage.trim() && !imageUrl) || !selectedUserId) return;
    
    setSending(true);
    const result = await sendMessage(replyMessage || 'صورة', undefined, undefined, true, selectedUserId, imageUrl);
    
    if (result.success) {
      // Send Telegram notification if enabled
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

    if (!file.type.startsWith('image/')) {
      toast({ title: 'خطأ', description: 'يرجى اختيار صورة فقط', variant: 'destructive' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'خطأ', description: 'حجم الصورة يجب أن يكون أقل من 5 ميجابايت', variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `support/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('images')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('images')
        .getPublicUrl(fileName);

      await handleSendReply(publicUrl);
    } catch (err: any) {
      console.error('Error uploading image:', err);
      toast({ title: 'خطأ', description: 'فشل في رفع الصورة', variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary/10" style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}>
          <MessageSquare size={24} className="text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">رسائل الدعم</h1>
          <p className="text-sm text-muted-foreground">
            {totalUnread > 0 ? `${totalUnread} رسالة غير مقروءة` : 'إدارة رسائل العملاء'}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4 h-[calc(100vh-16rem)]">
        {/* Conversations List */}
        <Card className="lg:col-span-1" style={{ borderRadius: '20px' }}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">المحادثات</CardTitle>
          </CardHeader>
          <CardContent className="p-2">
            <ScrollArea className="h-[calc(100vh-22rem)]">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  لا توجد رسائل
                </div>
              ) : (
                <div className="space-y-2">
                  {conversations.map((conv) => (
                    <button
                      key={conv.userId || 'anonymous'}
                      onClick={() => setSelectedUserId(conv.userId)}
                      className={`w-full p-3 text-right transition-colors ${
                        selectedUserId === conv.userId
                          ? 'bg-primary/10 border-primary'
                          : 'bg-muted/30 hover:bg-muted/50'
                      } border`}
                      style={{ borderRadius: '15px' }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <User size={14} className="text-muted-foreground shrink-0" />
                            <span className="font-medium truncate">
                              {conv.userName || 'مستخدم'}
                            </span>
                          </div>
                          {conv.userPhone && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                              <Phone size={12} />
                              <span dir="ltr">{conv.userPhone}</span>
                            </div>
                          )}
                          <p className="text-sm text-muted-foreground truncate mt-1">
                            {conv.lastMessage.imageUrl ? '📷 صورة' : conv.lastMessage.message}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs text-muted-foreground">
                            {format(conv.lastMessage.createdAt, 'HH:mm', { locale: ar })}
                          </span>
                          {conv.unreadCount > 0 && (
                            <Badge variant="default" className="h-5 min-w-5 flex items-center justify-center p-0">
                              {conv.unreadCount}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Chat Area */}
        <Card className="lg:col-span-2" style={{ borderRadius: '20px' }}>
          {selectedConversation ? (
            <div className="flex flex-col h-full">
              {/* Chat Header */}
              <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 flex items-center justify-center" style={{ borderRadius: '50%' }}>
                      <User size={20} className="text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold">{selectedConversation.userName || 'مستخدم'}</h3>
                      {selectedConversation.userPhone && (
                        <p className="text-sm text-muted-foreground" dir="ltr">
                          {selectedConversation.userPhone}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="telegram-notify" className="text-xs text-muted-foreground">إشعار تليجرام</Label>
                    <Switch 
                      id="telegram-notify"
                      checked={sendTelegramNotify} 
                      onCheckedChange={setSendTelegramNotify}
                    />
                  </div>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                  {selectedConversation.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[80%] p-3 ${
                          msg.isFromAdmin
                            ? 'bg-muted text-foreground'
                            : 'bg-primary text-primary-foreground'
                        }`}
                        style={{ borderRadius: '15px' }}
                      >
                        {msg.imageUrl && (
                          <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                            <img 
                              src={msg.imageUrl} 
                              alt="صورة مرفقة" 
                              className="max-w-full rounded-lg mb-2 cursor-pointer hover:opacity-90"
                              style={{ maxHeight: 200 }}
                            />
                          </a>
                        )}
                        {msg.message && msg.message !== 'صورة' && (
                          <p className="text-sm">{msg.message}</p>
                        )}
                        <div className={`flex items-center gap-1 mt-1 text-xs ${
                          msg.isFromAdmin ? 'text-muted-foreground' : 'text-primary-foreground/70'
                        }`}>
                          <Clock size={10} />
                          <span>{format(msg.createdAt, 'HH:mm', { locale: ar })}</span>
                          {msg.isFromAdmin && (
                            msg.isRead ? <CheckCheck size={12} /> : <Check size={12} />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Reply Input */}
              <div className="p-4 border-t border-border">
                <div className="flex gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || sending}
                    style={{ borderRadius: '15px' }}
                  >
                    {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                  </Button>
                  <Input
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder="اكتب ردك..."
                    onKeyPress={(e) => e.key === 'Enter' && handleSendReply()}
                    style={{ borderRadius: '15px' }}
                  />
                  <Button
                    onClick={() => handleSendReply()}
                    disabled={sending || uploading || !replyMessage.trim()}
                    style={{ borderRadius: '15px' }}
                  >
                    {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <div className="text-center">
                <MessageSquare size={48} className="mx-auto mb-4 opacity-30" />
                <p>اختر محادثة للرد عليها</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Support;