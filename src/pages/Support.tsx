import { useState, useEffect, useRef } from 'react';
import { Send, Cloud, MessageCircle, ImagePlus, Loader2, LogIn, Headphones, Sparkles, ShieldCheck, Clock, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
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
  const [message, setMessage] = useState('');
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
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

  const features = [
    { icon: Zap, title: 'رد سريع', desc: 'نرد على استفساراتك بأسرع وقت' },
    { icon: ShieldCheck, title: 'دعم موثوق', desc: 'فريق متخصص لمساعدتك' },
    { icon: Clock, title: 'متاح دائماً', desc: 'تواصل معنا في أي وقت' },
  ];

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 container mx-auto px-4 py-6 max-w-4xl">
        <div className="grid md:grid-cols-5 gap-6 items-start">

          {/* Left: Info Panel */}
          <div className="md:col-span-2 space-y-5 animate-fade-in">
            {/* Hero */}
            <div className="text-center md:text-right">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-3">
                <Headphones size={28} className="text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-foreground mb-1">
                {t('supportTitle') || 'مركز الدعم'}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                فريقنا جاهز لمساعدتك. تواصل معنا مباشرة عبر المحادثة.
              </p>
            </div>

            {/* Feature Cards */}
            <div className="space-y-3">
              {features.map((f, i) => (
                <div key={i} className="flex items-center gap-3 bg-card/60 backdrop-blur-sm rounded-2xl p-3 border border-border/50 transition-all hover:bg-card/90 hover:border-primary/20">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <f.icon size={18} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">{f.title}</p>
                    <p className="text-xs text-muted-foreground">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA on mobile if chat not open */}
            {!chatOpen && (
              <div className="md:hidden">
                <Button
                  onClick={() => { isLoggedIn ? setChatOpen(true) : null; }}
                  className="w-full h-12 rounded-2xl text-base gap-2 shadow-lg shadow-primary/20"
                  asChild={!isLoggedIn}
                >
                  {isLoggedIn ? (
                    <>
                      <MessageCircle size={18} />
                      ابدأ المحادثة
                    </>
                  ) : (
                    <Link to="/auth" className="flex items-center justify-center gap-2">
                      <LogIn size={18} />
                      سجّل دخولك للتواصل
                    </Link>
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Right: Chat Window */}
          <div className={`md:col-span-3 ${!chatOpen ? 'hidden md:block' : ''}`}>
            {!isLoggedIn ? (
              <div className="bg-card/70 backdrop-blur-sm rounded-3xl border border-border p-8 text-center shadow-cloud animate-scale-in">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                  <MessageCircle size={30} className="text-primary" />
                </div>
                <h2 className="text-lg font-bold text-foreground mb-2">ابدأ محادثة</h2>
                <p className="text-sm text-muted-foreground mb-5">سجّل دخولك للتواصل مع فريق الدعم</p>
                <Link to="/auth">
                  <Button size="lg" className="gap-2 rounded-2xl px-8 h-11 shadow-lg shadow-primary/20">
                    <LogIn size={16} />
                    {t('login')}
                  </Button>
                </Link>
              </div>
            ) : (
              <div
                className="bg-card/70 backdrop-blur-sm rounded-3xl border border-border shadow-cloud overflow-hidden flex flex-col animate-scale-in"
                style={{ height: 'min(520px, calc(100vh - 200px))' }}
              >
                {/* Chat Header */}
                <div className="px-4 py-3 border-b border-border/50 flex items-center gap-3 bg-muted/20">
                  <div className="relative">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                      <Cloud size={18} className="text-primary-foreground" />
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-card" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground">Cute Smile</p>
                    <p className="text-[11px] text-green-500 font-medium flex items-center gap-1">
                      <Sparkles size={9} />
                      متصل الآن
                    </p>
                  </div>
                  {/* Mobile close */}
                  <Button variant="ghost" size="icon" className="md:hidden h-8 w-8 rounded-lg" onClick={() => setChatOpen(false)}>
                    ✕
                  </Button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {loading && (
                    <div className="flex justify-center py-6">
                      <Loader2 size={22} className="animate-spin text-primary" />
                    </div>
                  )}
                  {messages.length === 0 && !loading && (
                    <div className="flex flex-col items-center justify-center py-10 gap-2">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <MessageCircle size={22} className="text-primary" />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        مرحباً <span className="font-bold text-foreground">{userName}</span> 👋
                      </p>
                      <p className="text-xs text-muted-foreground">كيف يمكننا مساعدتك؟</p>
                    </div>
                  )}
                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'} animate-fade-in`}>
                      {msg.isFromAdmin && (
                        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0 mt-1 ml-1.5">
                          <Cloud size={12} className="text-primary-foreground" />
                        </div>
                      )}
                      <div
                        className={`max-w-[78%] px-3.5 py-2 text-[13px] leading-relaxed ${
                          msg.isFromAdmin
                            ? 'bg-muted/50 text-foreground'
                            : 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground'
                        }`}
                        style={{
                          borderRadius: msg.isFromAdmin ? '4px 18px 18px 18px' : '18px 18px 4px 18px',
                        }}
                      >
                        {msg.imageUrl && (
                          <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                            <img src={msg.imageUrl} alt="" className="max-w-full rounded-lg mb-1.5 hover:opacity-90" style={{ maxHeight: 150 }} />
                          </a>
                        )}
                        {msg.message && msg.message !== t('attachedImage') && (
                          <p>{msg.message}</p>
                        )}
                        <p className={`text-[9px] mt-1 ${msg.isFromAdmin ? 'text-muted-foreground' : 'opacity-50'}`}>
                          {msg.createdAt.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-2.5 border-t border-border/40 bg-muted/10">
                  <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex items-center gap-1.5">
                    <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="shrink-0 h-9 w-9 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
                    >
                      {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                    </Button>
                    <Input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t('typeYourMessage') || 'اكتب رسالتك...'}
                      className="flex-1 rounded-lg border-border/40 bg-background/40 focus:bg-background h-9 text-sm"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={!message.trim() || uploading}
                      className="shrink-0 h-9 w-9 rounded-lg shadow-md shadow-primary/15 disabled:shadow-none"
                    >
                      <Send size={14} />
                    </Button>
                  </form>
                </div>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default SupportPage;
