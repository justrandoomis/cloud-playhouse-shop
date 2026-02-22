import { useState, useEffect, useRef } from 'react';
import { Send, Cloud, MessageCircle, ImagePlus, Loader2, LogIn, Headphones, Sparkles, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useSupportMessages } from '@/hooks/useSupportMessages';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';

const SupportPage = () => {
  const { toast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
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
        if (profile?.full_name) {
          setUserName(profile.full_name);
        }
      }
    };
    checkUser();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (imageUrl?: string) => {
    const text = message.trim();
    if (!text && !imageUrl) return;
    try {
      await sendMessage(imageUrl || text, userName || 'زائر', undefined, !!imageUrl);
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
      await handleSend(publicUrl);
    } catch {
      toast({ title: t('error'), description: t('uploadFailed'), variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 container mx-auto px-4 py-6 max-w-2xl">
        {/* Hero Section */}
        <div className="text-center mb-6 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-primary/10 mb-4">
            <Headphones size={32} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-1">
            {t('supportTitle') || 'خدمة الدعم'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t('supportSubtitle') || 'نحن هنا لمساعدتك على مدار الساعة'}
          </p>
        </div>

        {!isLoggedIn ? (
          /* Not Logged In State */
          <div className="bg-card/80 backdrop-blur-sm rounded-3xl border border-border p-8 text-center animate-scale-in shadow-cloud">
            <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
              <MessageCircle size={36} className="text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground mb-2">
              {t('loginToChat') || 'سجّل دخولك للتواصل معنا'}
            </h2>
            <p className="text-sm text-muted-foreground mb-6 max-w-xs mx-auto">
              يمكنك التحدث مع فريق الدعم مباشرة بعد تسجيل الدخول
            </p>
            <Link to="/auth">
              <Button size="lg" className="gap-2 rounded-2xl px-8 h-12 text-base shadow-lg shadow-primary/20">
                <LogIn size={18} />
                {t('login')}
              </Button>
            </Link>
          </div>
        ) : (
          /* Chat Area */
          <div className="bg-card/80 backdrop-blur-sm rounded-3xl border border-border shadow-cloud overflow-hidden flex flex-col animate-scale-in"
            style={{ height: 'calc(100vh - 280px)', minHeight: '400px' }}
          >
            {/* Online Status Bar */}
            <div className="px-4 py-3 bg-muted/30 border-b border-border/50 flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <Cloud size={20} className="text-primary-foreground" />
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-card" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">Cute Smile</p>
                <p className="text-xs text-green-500 font-medium flex items-center gap-1">
                  <Sparkles size={10} />
                  متصل الآن
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loading && (
                <div className="flex justify-center py-8">
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 size={24} className="animate-spin text-primary" />
                    <span className="text-xs text-muted-foreground">جاري التحميل...</span>
                  </div>
                </div>
              )}
              {messages.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <MessageCircle size={28} className="text-primary" />
                  </div>
                  <p className="text-sm text-muted-foreground text-center">
                    {t('hello')} <span className="font-bold text-foreground">{userName}</span>! 👋
                  </p>
                  <p className="text-xs text-muted-foreground">اكتب رسالتك وسنرد عليك في أقرب وقت</p>
                </div>
              )}
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'} animate-fade-in`}>
                  {msg.isFromAdmin && (
                    <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0 mt-1 ml-2">
                      <Cloud size={14} className="text-primary-foreground" />
                    </div>
                  )}
                  <div
                    className={`max-w-[75%] px-4 py-2.5 ${
                      msg.isFromAdmin
                        ? 'bg-muted/60 text-foreground'
                        : 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground'
                    }`}
                    style={{
                      borderRadius: msg.isFromAdmin ? '4px 20px 20px 20px' : '20px 20px 4px 20px',
                    }}
                  >
                    {msg.imageUrl && (
                      <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                        <img src={msg.imageUrl} alt={t('attachedImage')} className="max-w-full rounded-xl mb-2 cursor-pointer hover:opacity-90 shadow-sm" style={{ maxHeight: 180 }} />
                      </a>
                    )}
                    {msg.message && msg.message !== t('attachedImage') && (
                      <p className="text-sm leading-relaxed">{msg.message}</p>
                    )}
                    <p className={`text-[10px] mt-1.5 ${msg.isFromAdmin ? 'text-muted-foreground' : 'opacity-60'}`}>
                      {msg.createdAt.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-3 border-t border-border/50 bg-muted/20">
              <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex items-center gap-2">
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="shrink-0 h-10 w-10 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                >
                  {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                </Button>
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t('typeYourMessage') || 'اكتب رسالتك...'}
                  className="flex-1 rounded-xl border-border/50 bg-background/50 focus:bg-background transition-colors h-10"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!message.trim() || uploading}
                  className="shrink-0 h-10 w-10 rounded-xl shadow-lg shadow-primary/20 transition-all hover:scale-105 disabled:shadow-none"
                >
                  <Send size={16} />
                </Button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SupportPage;
