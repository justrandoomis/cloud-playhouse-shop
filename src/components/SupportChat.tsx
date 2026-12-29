import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Cloud, User, ImagePlus, Loader2, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useSupportMessages } from '@/hooks/useSupportMessages';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';

const SupportChat = ({ autoOpen = false, onClose }: { autoOpen?: boolean; onClose?: () => void }) => {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(autoOpen);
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
        // Get user profile name
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('user_id', user.id)
          .single();
        if (profile?.full_name) {
          setUserName(profile.full_name);
        }
      } else {
        setIsLoggedIn(false);
      }
    };
    checkUser();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUserId(session.user.id);
        setIsLoggedIn(true);
      } else {
        setUserId(undefined);
        setIsLoggedIn(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (imageUrl?: string) => {
    if (!message.trim() && !imageUrl) return;

    const result = await sendMessage(message || t('attachedImage'), userName, '', false, undefined, imageUrl);
    if (result.success) {
      setMessage('');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({ title: t('error'), description: t('imageOnly'), variant: 'destructive' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: t('error'), description: t('imageTooLarge'), variant: 'destructive' });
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
    } catch (err) {
      console.error('Error uploading image:', err);
      toast({ title: t('error'), description: t('uploadFailed'), variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    onClose?.();
  };

  return (
    <>
      {/* Floating Button - only show when not opened from bottom nav */}
      {!isOpen && !autoOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 md:bottom-6 left-6 z-40 flex items-center justify-center bg-primary text-primary-foreground shadow-lg hover:scale-105 transition-transform duration-200"
          style={{
            width: 56,
            height: 48,
            borderRadius: '70% 60% 70% 60% / 60% 70% 50% 60%',
            boxShadow: '0 8px 30px -10px hsl(var(--primary) / 0.5)',
          }}
          aria-label={t('support')}
        >
          <MessageCircle size={22} />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className="fixed bottom-20 md:bottom-6 left-6 z-40 w-80 sm:w-96 bg-card border border-border shadow-2xl animate-scale-in overflow-hidden"
          style={{
            borderRadius: '30px 30px 10px 30px',
            maxHeight: 'calc(100vh - 100px)',
          }}
        >
          {/* Header */}
          <div 
            className="bg-primary text-primary-foreground p-4 flex items-center justify-between"
            style={{
              borderRadius: '30px 30px 0 0',
            }}
          >
            <div className="flex items-center gap-3">
              <div 
                className="bg-primary-foreground/20 p-2"
                style={{ borderRadius: '50%' }}
              >
                <Cloud size={20} />
              </div>
              <div>
                <h3 className="font-bold">{t('supportTitle')}</h3>
                <p className="text-xs opacity-80">{t('supportSubtitle')}</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={handleClose}
              className="text-primary-foreground hover:bg-primary-foreground/20"
            >
              <X size={20} />
            </Button>
          </div>

          {/* Login Required or Messages */}
          {!isLoggedIn ? (
            <div className="p-6 space-y-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <LogIn size={32} className="text-primary" />
                </div>
                <h4 className="font-bold text-foreground mb-2">{t('loginRequired')}</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  {t('loginToChat')}
                </p>
                <Link to="/auth?redirect=chat">
                  <Button 
                    className="w-full gap-2"
                    style={{ borderRadius: '15px' }}
                  >
                    <LogIn size={18} />
                    {t('login')}
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Messages */}
              <div 
                className="p-4 space-y-3 overflow-y-auto bg-gradient-to-b from-primary/5 to-transparent"
                style={{ height: 300 }}
              >
                {messages.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    <Cloud size={40} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">{t('hello')} {userName}! {t('howCanWeHelp')}</p>
                  </div>
                )}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 ${
                        msg.isFromAdmin
                          ? 'bg-muted'
                          : 'bg-primary text-primary-foreground'
                      }`}
                      style={{
                        borderRadius: msg.isFromAdmin 
                          ? '20px 20px 20px 5px' 
                          : '20px 20px 5px 20px',
                      }}
                    >
                      {msg.imageUrl && (
                        <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer">
                          <img 
                            src={msg.imageUrl} 
                            alt={t('attachedImage')} 
                            className="max-w-full rounded-lg mb-2 cursor-pointer hover:opacity-90"
                            style={{ maxHeight: 150 }}
                          />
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
              <div className="p-4 border-t border-border bg-card">
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex gap-2"
                >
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
                    disabled={uploading}
                    className="shrink-0"
                    style={{ borderRadius: '50%' }}
                  >
                    {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                  </Button>
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t('typeYourMessage')}
                    className="flex-1"
                    style={{ borderRadius: '20px' }}
                  />
                  <Button 
                    type="submit" 
                    size="icon"
                    disabled={!message.trim() || uploading}
                    style={{ 
                      borderRadius: '50%',
                      width: 40,
                      height: 40,
                    }}
                  >
                    <Send size={18} />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default SupportChat;
