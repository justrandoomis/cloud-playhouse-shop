import { useState, useEffect, useRef } from 'react';
import { Send, Cloud, MessageCircle, ImagePlus, Loader2, LogIn, Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useSupportMessages } from '@/hooks/useSupportMessages';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import Header from '@/components/Header';

const quickReplies = [
  'أين طلبي؟',
  'مشكلة في منتج',
  'استفسار عن التوصيل',
  'طلب إرجاع',
];

const SupportPage = () => {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [message, setMessage] = useState('');
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { messages, sendMessage, loading } = useSupportMessages(userId);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        setIsLoggedIn(true);
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('user_id', user.id)
          .maybeSingle();
        if (profile?.full_name) setUserName(profile.full_name);
      }
    };
    checkUser();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (text?: string) => {
    const content = text || message.trim();
    if (!content) return;
    try {
      await sendMessage(content, userName || 'زائر');
      setMessage('');
    } catch {
      toast({ title: t('error'), description: t('messageFailed'), variant: 'destructive' });
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: t('error'), description: t('fileTooLarge'), variant: 'destructive' });
      return;
    }
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `support/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('images').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(fileName);
      await sendMessage(t('attachedImage') || 'صورة مرفقة', userName || 'زائر', undefined, false, undefined, publicUrl);
    } catch {
      toast({ title: t('error'), description: t('uploadFailed'), variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center max-w-sm space-y-5">
            <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <MessageCircle size={36} className="text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">مركز الدعم</h1>
            <p className="text-muted-foreground text-sm">سجّل دخولك للتواصل مع فريق الدعم</p>
            <Link to="/auth">
              <Button size="lg" className="gap-2 rounded-2xl px-8 h-12 shadow-lg shadow-primary/20 mt-2">
                <LogIn size={18} />
                {t('login')}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      {/* Chat Container - fills remaining height */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Chat Header Bar */}
        <div className="border-b border-border/50 bg-card/80 backdrop-blur-md px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md">
                <Cloud size={20} className="text-primary-foreground" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-card" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground">فريق دعم Cute Smile</p>
              <p className="text-[11px] text-green-500 font-medium flex items-center gap-1">
                <Sparkles size={10} />
                متصل الآن • نرد بأسرع وقت
              </p>
            </div>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-4 py-4 space-y-3">
            {loading && (
              <div className="flex justify-center py-10">
                <Loader2 size={28} className="animate-spin text-primary" />
              </div>
            )}

            {messages.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <MessageCircle size={28} className="text-primary" />
                </div>
                <p className="text-base text-foreground font-semibold">
                  مرحباً {userName ? userName : ''} 👋
                </p>
                <p className="text-sm text-muted-foreground">كيف يمكننا مساعدتك اليوم؟</p>

                {/* Quick Replies */}
                <div className="flex flex-wrap justify-center gap-2 mt-4 max-w-md">
                  {quickReplies.map((qr) => (
                    <button
                      key={qr}
                      onClick={() => handleSend(qr)}
                      className="text-xs px-4 py-2 rounded-full border border-border bg-card hover:bg-primary/10 hover:border-primary/30 text-foreground transition-all"
                    >
                      {qr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'} animate-fade-in`}>
                {msg.isFromAdmin && (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0 mt-1 ml-2">
                    <Cloud size={13} className="text-primary-foreground" />
                  </div>
                )}
                <div
                  className={`max-w-[75%] px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                    msg.isFromAdmin
                      ? 'bg-muted/60 text-foreground rounded-t-2xl rounded-br-2xl rounded-bl-md'
                      : 'bg-gradient-to-br from-primary to-primary/85 text-primary-foreground rounded-t-2xl rounded-bl-2xl rounded-br-md'
                  }`}
                >
                  {msg.imageUrl && (
                    <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                      <img src={msg.imageUrl} alt="" className="max-w-full rounded-lg mb-2 hover:opacity-90 transition-opacity" style={{ maxHeight: 200 }} />
                    </a>
                  )}
                  {msg.message && msg.message !== t('attachedImage') && (
                    <p>{msg.message}</p>
                  )}
                  <p className={`text-[10px] mt-1.5 ${msg.isFromAdmin ? 'text-muted-foreground' : 'opacity-60'}`}>
                    {msg.createdAt.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Quick Replies when messages exist */}
        {messages.length > 0 && (
          <div className="border-t border-border/30 bg-card/40 backdrop-blur-sm px-4 py-2">
            <div className="max-w-3xl mx-auto flex gap-2 overflow-x-auto no-scrollbar">
              {quickReplies.map((qr) => (
                <button
                  key={qr}
                  onClick={() => handleSend(qr)}
                  className="text-[11px] px-3 py-1.5 rounded-full border border-border/60 bg-background/60 hover:bg-primary/10 hover:border-primary/30 text-muted-foreground hover:text-foreground whitespace-nowrap transition-all shrink-0"
                >
                  {qr}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Bar */}
        <div className="border-t border-border/50 bg-card/80 backdrop-blur-md px-4 py-3">
          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="max-w-3xl mx-auto flex items-center gap-2"
          >
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="shrink-0 h-10 w-10 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10"
            >
              {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            </Button>
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('typeYourMessage') || 'اكتب رسالتك...'}
              className="flex-1 rounded-full border-border/50 bg-background/60 focus:bg-background h-10 text-sm px-4"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!message.trim() || uploading}
              className="shrink-0 h-10 w-10 rounded-full shadow-md shadow-primary/20 disabled:shadow-none"
            >
              <Send size={16} />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
