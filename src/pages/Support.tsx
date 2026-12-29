import { useState, useEffect, useRef } from 'react';
import { Send, Cloud, MessageCircle, ImagePlus, Loader2, LogIn, Sparkles, ArrowRight, Headphones, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useSupportMessages } from '@/hooks/useSupportMessages';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/hooks/useAuth';
import { useAccountProfile } from '@/hooks/useAccountProfile';
import { supabase } from '@/integrations/supabase/client';
import GlobalChatView from '@/components/GlobalChatView';
import { communityCopy } from './communityCopy';

const GlobalChatPage = () => {
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const copy = communityCopy[language];
  const quickReplies = copy.quick.map((text, index) => ({ text, emoji: ['📦','⚠️','🚚','↩️','💬'][index] }));
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'chat' | 'support'>('chat');
  const [message, setMessage] = useState('');
  const { profile } = useAccountProfile();
  const userId = user?.id;
  const userName = profile.data?.full_name ?? '';
  const userPhone = profile.data?.phone ?? '';
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { messages, sendMessage, loading } = useSupportMessages(userId, false);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      navigate('/cloud-admin-panel/support', { replace: true });
    }
  }, [authLoading, isAdmin, navigate]);

  useEffect(() => {
    setMessage('');
  }, [userId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeTab]);

  const handleSend = async (text?: string) => {
    const content = text || message.trim();
    if (!content || sending || uploading) return;
    setSending(true);
    try {
      const result = await sendMessage(content, userName || copy.guest, userPhone || undefined);
      if (!result.success) return;
      if (!text) setMessage(current => current === message ? '' : current);
      inputRef.current?.focus();
    } finally {
      setSending(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: t('error'), description: t('imageTooLarge'), variant: 'destructive' });
      return;
    }
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `support/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('images').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(fileName);
      await sendMessage('📷 صورة مرفقة', userName || copy.guest, userPhone || undefined, false, undefined, publicUrl);
    } catch {
      toast({ title: t('error'), description: t('uploadFailed'), variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (authLoading || isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <div className="min-h-[100dvh] bg-gradient-to-b from-primary/10 via-background to-background flex flex-col items-center justify-center p-4 pb-24">
          <div className="text-center max-w-md space-y-6 rounded-[2rem] border border-border bg-card px-7 py-10 shadow-xl shadow-primary/10">
            <div className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-lg shadow-primary/10">
              <Users size={40} className="text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">{copy.community}</h1>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {copy.intro}
              </p>
            </div>
            <Button asChild size="lg" className="gap-2 px-8 h-12 shadow-lg shadow-primary/20 mt-2 rounded-2xl">
              <Link to="/auth?redirect=chat">
                <LogIn size={18} />
                {t('login')}
              </Link>
            </Button>
            <Link className="block text-sm font-bold text-primary underline underline-offset-4" to="/help">{copy.help}</Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col bg-gradient-to-b from-primary/5 to-background" style={{ height: '100dvh' }}>
        {/* Top Tab Bar */}
        <header className="shrink-0 border-b border-border bg-card/95 backdrop-blur-xl z-10">
          <div className="max-w-2xl mx-auto flex items-center px-4 pt-3 pb-0 gap-2">
            <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-xl">
              <Link to="/" aria-label={t('home')}><ArrowRight size={18} className="ltr:rotate-180" /></Link>
            </Button>
            <h1 className="text-base font-bold text-foreground flex-1">{copy.community}</h1>
            <Link className="text-sm font-bold text-primary underline underline-offset-4" to="/help">{copy.help}</Link>
          </div>
          {/* Tabs */}
          <div className="max-w-2xl mx-auto flex px-4 mt-2">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-2.5 text-sm font-bold text-center border-b-2 transition-all ${
                activeTab === 'chat'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <span className="flex items-center justify-center gap-1.5">
                <Users size={16} />
                {copy.chat}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('support')}
              className={`flex-1 py-2.5 text-sm font-bold text-center border-b-2 transition-all ${
                activeTab === 'support'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <span className="flex items-center justify-center gap-1.5">
                <Headphones size={16} />
                {t('support')}
              </span>
            </button>
          </div>
        </header>

        {/* Content */}
        {activeTab === 'chat' ? (
          <GlobalChatView />
        ) : (
          <>
            {/* Support Messages Area */}
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
                {loading && messages.length === 0 && (
                  <div className="flex justify-center py-16">
                    <Loader2 size={28} className="animate-spin text-primary" />
                  </div>
                )}

                {messages.length === 0 && !loading && (
                  <div className="flex flex-col items-center justify-center py-12 gap-4">
                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center">
                      <MessageCircle size={32} className="text-primary" />
                    </div>
                    <div className="text-center">
                      <p className="text-lg text-foreground font-bold">
                        {t('hello')} {userName} 👋
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">{t('howCanWeHelp')}</p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 mt-2 max-w-md">
                      {quickReplies.map((qr) => (
                        <button
                          key={qr.text}
                          onClick={() => handleSend(qr.text)}
                          className="text-xs px-4 py-2.5 border border-border bg-card hover:bg-primary/5 hover:border-primary/30 text-foreground transition-all flex items-center gap-1.5 shadow-sm"
                          style={{ borderRadius: '20px' }}
                        >
                          <span>{qr.emoji}</span>
                          {qr.text}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg, i) => {
                  const showDate = i === 0 || 
                    msg.createdAt.toDateString() !== messages[i - 1].createdAt.toDateString();
                  
                  return (
                    <div key={msg.id}>
                      {showDate && (
                        <div className="flex items-center gap-3 my-4">
                          <div className="flex-1 h-px bg-border" />
                          <span className="text-[10px] text-muted-foreground font-medium px-2">
                            {msg.createdAt.toLocaleDateString(language === 'en' ? 'en' : language === 'ku' ? 'ckb-IQ' : 'ar-IQ', { weekday: 'long', month: 'short', day: 'numeric' })}
                          </span>
                          <div className="flex-1 h-px bg-border" />
                        </div>
                      )}
                      <div className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'}`}>
                        {msg.isFromAdmin && (
                          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shrink-0 mt-1 ml-2 shadow-sm">
                            <Cloud size={13} className="text-primary-foreground" />
                          </div>
                        )}
                        <div
                          className={`max-w-[78%] px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                            msg.isFromAdmin
                              ? 'bg-muted/70 text-foreground rounded-t-2xl rounded-br-2xl rounded-bl-md'
                              : 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-t-2xl rounded-bl-2xl rounded-br-md shadow-primary/15'
                          }`}
                        >
                          {msg.imageUrl && (
                            <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                              <img src={msg.imageUrl} alt={t('attachedImage')} className="max-w-full rounded-xl mb-2 hover:opacity-90 transition-opacity" style={{ maxHeight: 200 }} />
                            </a>
                          )}
                          {msg.message && !(msg.imageUrl && msg.message === '📷 صورة مرفقة') && (
                            <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                          )}
                          <p className={`text-[10px] mt-1.5 ${msg.isFromAdmin ? 'text-muted-foreground' : 'opacity-60'}`}>
                            {msg.createdAt.toLocaleTimeString(language === 'en' ? 'en' : language === 'ku' ? 'ckb-IQ' : 'ar-IQ', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Quick Replies strip */}
            {messages.length > 0 && (
              <div className="shrink-0 border-t border-border/40 bg-card/50 px-4 py-2">
                <div className="max-w-2xl mx-auto flex gap-2 overflow-x-auto no-scrollbar">
                  {quickReplies.map((qr) => (
                    <button
                      key={qr.text}
                      onClick={() => handleSend(qr.text)}
                      className="text-[11px] px-3 py-1.5 border border-border/60 bg-background/60 hover:bg-primary/10 hover:border-primary/30 text-muted-foreground hover:text-foreground whitespace-nowrap transition-all shrink-0"
                      style={{ borderRadius: '20px' }}
                    >
                      {qr.emoji} {qr.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Support Input Bar */}
            <div className="shrink-0 border-t border-border bg-card/95 backdrop-blur-xl px-4 py-3 mb-16" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
              <form
                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                className="max-w-2xl mx-auto flex items-center gap-2"
              >
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={t('attachedImage')}
                  disabled={uploading || sending}
                  className="shrink-0 h-10 w-10 text-muted-foreground hover:text-primary hover:bg-primary/10"
                  style={{ borderRadius: '12px' }}
                >
                  {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                </Button>
                <Input
                  ref={inputRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  aria-label={t('typeMessage')}
                  placeholder={t('typeMessage')}
                  className="flex-1 border-border/50 bg-background/60 focus:bg-background h-10 text-sm px-4"
                  style={{ borderRadius: '20px' }}
                  autoComplete="off"
                />
                <Button
                  type="submit"
                  size="icon"
                  aria-label={t('sendMessage')}
                  disabled={!message.trim() || uploading || sending}
                  className="shrink-0 h-10 w-10 shadow-md shadow-primary/20 disabled:shadow-none"
                  style={{ borderRadius: '14px' }}
                >
                  <Send size={16} />
                </Button>
              </form>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default GlobalChatPage;
