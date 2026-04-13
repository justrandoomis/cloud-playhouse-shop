import { useState, useEffect, useRef } from 'react';
import { Send, ImagePlus, Loader2, Trash2, Play, Pause } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useGlobalChat } from '@/hooks/useGlobalChat';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import VoiceRecorder from './VoiceRecorder';
import OnboardingGate from './OnboardingGate';

const GlobalChatView = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { messages, loading, sending, sendMessage, deleteMessage, uploadMedia } = useGlobalChat();
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    await sendMessage(t);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    const isGif = file.type === 'image/gif';
    const maxSize = isVideo ? 50 * 1024 * 1024 : 5 * 1024 * 1024;

    if (file.size > maxSize) {
      toast({ title: 'خطأ', description: `الحد الأقصى ${isVideo ? '50MB' : '5MB'}`, variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      const type = isGif ? 'gif' : isVideo ? 'video' : 'image';
      const url = await uploadMedia(file, type);
      if (url) await sendMessage(undefined, url, type);
    } catch {
      toast({ title: 'خطأ', description: 'فشل في رفع الملف', variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleVoiceRecorded = async (blob: Blob) => {
    setUploading(true);
    try {
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
      const url = await uploadMedia(file, 'voice');
      if (url) await sendMessage(undefined, url, 'voice');
    } catch {
      toast({ title: 'خطأ', description: 'فشل في رفع التسجيل', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <OnboardingGate>
      <div className="flex flex-col flex-1 min-h-0">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3 space-y-3">
          {loading && messages.length === 0 && (
            <div className="flex justify-center py-16">
              <Loader2 size={28} className="animate-spin text-primary" />
            </div>
          )}

          {messages.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <div className="text-4xl">💬</div>
              <p className="text-foreground font-bold">مرحباً بك في الدردشة الجماعية!</p>
              <p className="text-sm text-muted-foreground">كن أول من يبدأ المحادثة</p>
            </div>
          )}

          {messages.map((msg, i) => {
            const isOwn = msg.user_id === user?.id;
            const showAvatar = i === 0 || messages[i - 1].user_id !== msg.user_id;
            const showDate = i === 0 ||
              new Date(msg.created_at).toDateString() !== new Date(messages[i - 1].created_at).toDateString();

            return (
              <div key={msg.id}>
                {showDate && (
                  <div className="flex items-center gap-3 my-4">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-[10px] text-muted-foreground font-medium px-2">
                      {new Date(msg.created_at).toLocaleDateString('ar-IQ', { weekday: 'long', month: 'short', day: 'numeric' })}
                    </span>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                )}
                <div className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                  {/* Avatar */}
                  <div className="w-8 shrink-0">
                    {showAvatar && (
                      <Avatar className="w-8 h-8">
                        {msg.avatar_url && <AvatarImage src={msg.avatar_url} />}
                        <AvatarFallback className="text-xs bg-primary/10 text-primary">
                          {msg.user_name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                  {/* Bubble */}
                  <div className={`max-w-[75%] group relative`}>
                    {showAvatar && !isOwn && (
                      <p className="text-[11px] font-bold text-primary mb-0.5 px-1">{msg.user_name}</p>
                    )}
                    <div
                      className={`px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                        isOwn
                          ? 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-t-2xl rounded-bl-2xl rounded-br-md'
                          : 'bg-muted/70 text-foreground rounded-t-2xl rounded-br-2xl rounded-bl-md'
                      }`}
                    >
                      {/* Media */}
                      {msg.media_url && msg.media_type === 'image' && (
                        <a href={msg.media_url} target="_blank" rel="noopener noreferrer">
                          <img src={msg.media_url} alt="" className="max-w-full rounded-xl mb-1.5 hover:opacity-90 transition-opacity" style={{ maxHeight: 200 }} loading="lazy" />
                        </a>
                      )}
                      {msg.media_url && msg.media_type === 'gif' && (
                        <img src={msg.media_url} alt="GIF" className="max-w-full rounded-xl mb-1.5" style={{ maxHeight: 200 }} loading="lazy" />
                      )}
                      {msg.media_url && msg.media_type === 'video' && (
                        <video src={msg.media_url} controls className="max-w-full rounded-xl mb-1.5" style={{ maxHeight: 200 }} />
                      )}
                      {msg.media_url && msg.media_type === 'voice' && (
                        <audio src={msg.media_url} controls className="w-full max-w-[220px]" />
                      )}

                      {msg.message && <p className="whitespace-pre-wrap">{msg.message}</p>}
                      <p className={`text-[10px] mt-1 ${isOwn ? 'opacity-60' : 'text-muted-foreground'}`}>
                        {new Date(msg.created_at).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    {/* Delete */}
                    {isOwn && (
                      <button
                        onClick={() => deleteMessage(msg.id)}
                        className="absolute -top-1 -left-1 opacity-0 group-hover:opacity-100 transition-opacity w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-sm"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="shrink-0 border-t border-border bg-card/95 backdrop-blur-xl px-4 py-3 mb-16 md:mb-0" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="max-w-2xl mx-auto flex items-center gap-2"
          >
            <input
              type="file"
              accept="image/*,video/*,image/gif"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="shrink-0 h-10 w-10 text-muted-foreground hover:text-primary hover:bg-primary/10"
              style={{ borderRadius: '12px' }}
            >
              {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            </Button>
            <VoiceRecorder onRecorded={handleVoiceRecorded} disabled={uploading} />
            <Input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="اكتب رسالتك..."
              className="flex-1 border-border/50 bg-background/60 focus:bg-background h-10 text-sm px-4"
              style={{ borderRadius: '20px' }}
              autoComplete="off"
              maxLength={1000}
            />
            <Button
              type="submit"
              size="icon"
              disabled={!text.trim() || sending || uploading}
              className="shrink-0 h-10 w-10 shadow-md shadow-primary/20 disabled:shadow-none"
              style={{ borderRadius: '14px' }}
            >
              <Send size={16} />
            </Button>
          </form>
        </div>
      </div>
    </OnboardingGate>
  );
};

export default GlobalChatView;
