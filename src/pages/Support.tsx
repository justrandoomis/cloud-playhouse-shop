import { useState, useEffect, useRef } from 'react';
import { ArrowRight, Send, Cloud, MessageCircle, User, ImagePlus, Loader2, LogIn } from 'lucide-react';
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
      await sendMessage(
        imageUrl || text,
        userName || 'زائر',
        undefined,
        !!imageUrl
      );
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

      const { error: uploadError } = await supabase.storage
        .from('images')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('images')
        .getPublicUrl(fileName);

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
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowRight size={18} />
          <span>{t('supportTitle') || 'خدمة الدعم'}</span>
        </button>

        <div className="bg-card rounded-3xl border border-border shadow-cloud overflow-hidden flex flex-col" style={{ minHeight: 'calc(100vh - 220px)' }}>
          {/* Header */}
          <div className="bg-primary text-primary-foreground p-4 flex items-center gap-3">
            <div className="bg-primary-foreground/20 p-2 rounded-full">
              <Cloud size={20} />
            </div>
            <div>
              <h3 className="font-bold">{t('supportTitle') || 'خدمة الدعم'}</h3>
              <p className="text-xs opacity-80">{t('supportSubtitle') || 'نحن هنا لمساعدتك'}</p>
            </div>
          </div>

          {/* Messages */}
          {!isLoggedIn ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 gap-4">
              <MessageCircle size={48} className="text-muted-foreground opacity-50" />
              <p className="text-muted-foreground text-center">{t('loginToChat') || 'يرجى تسجيل الدخول للتواصل مع الدعم'}</p>
              <Link to="/auth">
                <Button className="gap-2 rounded-full">
                  <LogIn size={16} />
                  {t('login')}
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ maxHeight: 'calc(100vh - 380px)' }}>
                {loading && (
                  <div className="flex justify-center py-4">
                    <Loader2 className="animate-spin text-primary" />
                  </div>
                )}
                {messages.length === 0 && !loading && (
                  <div className="text-center text-muted-foreground py-8">
                    <Cloud size={40} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">{t('hello')} {userName}! {t('howCanWeHelp')}</p>
                  </div>
                )}
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'}`}>
                    <div
                      className={`max-w-[80%] p-3 ${
                        msg.isFromAdmin ? 'bg-muted' : 'bg-primary text-primary-foreground'
                      }`}
                      style={{
                        borderRadius: msg.isFromAdmin ? '20px 20px 20px 5px' : '20px 20px 5px 20px',
                      }}
                    >
                      {msg.imageUrl && (
                        <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                          <img src={msg.imageUrl} alt={t('attachedImage')} className="max-w-full rounded-lg mb-2 cursor-pointer hover:opacity-90" style={{ maxHeight: 150 }} />
                        </a>
                      )}
                      {msg.message && msg.message !== t('attachedImage') && (
                        <p className="text-sm">{msg.message}</p>
                      )}
                      <p className={`text-[10px] mt-1 ${msg.isFromAdmin ? 'text-muted-foreground' : 'opacity-70'}`}>
                        {msg.createdAt.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-border">
                <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
                  <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                  <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="shrink-0 rounded-full">
                    {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                  </Button>
                  <Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('typeYourMessage') || 'اكتب رسالتك...'} className="flex-1 rounded-full" />
                  <Button type="submit" size="icon" disabled={!message.trim() || uploading} className="rounded-full" style={{ width: 40, height: 40 }}>
                    <Send size={18} />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default SupportPage;
