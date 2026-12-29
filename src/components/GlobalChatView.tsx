import { useState, useEffect, useRef } from 'react';
import { Send, ImagePlus, Loader2, Trash2, Pencil, Pin, PinOff, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useGlobalChat, ChatMessage } from '@/hooks/useGlobalChat';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import VoiceRecorder from './VoiceRecorder';
import OnboardingGate from './OnboardingGate';
import { communityCopy } from '@/pages/communityCopy';

const GlobalChatView = () => {
  const { user, isAdmin } = useAuth();
  const { t, language } = useLanguage();
  const copy = communityCopy[language];
  const locale = language === 'en' ? 'en' : language === 'ku' ? 'ckb-IQ' : 'ar-IQ';
  const { toast } = useToast();
  const { messages, pinnedMessages, loading, sending, sendMessage, editMessage, togglePin, deleteMessage, uploadMedia } = useGlobalChat();
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [showPinned, setShowPinned] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (editingId) editInputRef.current?.focus();
  }, [editingId]);

  const handleSend = async () => {
    if (!text.trim() || sending || uploading) return;
    try {
      await sendMessage(text.trim());
      setText(current => current === text ? '' : current);
      inputRef.current?.focus();
    } catch {
      toast({ title: copy.sendFailed, variant: 'destructive' });
    }
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setEditingId(msg.id);
    setEditText(msg.message || '');
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editText.trim()) return;
    if (!await editMessage(editingId, editText.trim())) return;
    setEditingId(null);
    setEditText('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isGif = file.type === 'image/gif';
    const maxSize = isVideo ? 50 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({ title: t('error'), description: `${copy.limit} ${isVideo ? '50MB' : '5MB'}`, variant: 'destructive' });
      return;
    }
    setUploading(true);
    try {
      const type = isGif ? 'gif' : isVideo ? 'video' : 'image';
      const url = await uploadMedia(file, type);
      if (url) await sendMessage(undefined, url, type);
    } catch {
      toast({ title: t('error'), description: copy.sendFailed, variant: 'destructive' });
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
      toast({ title: t('error'), description: copy.sendFailed, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const renderMessage = (msg: ChatMessage, i: number, list: ChatMessage[]) => {
    const isOwn = msg.user_id === user?.id;
    const showAvatar = i === 0 || list[i - 1].user_id !== msg.user_id;
    const showDate = i === 0 ||
      new Date(msg.created_at).toDateString() !== new Date(list[i - 1].created_at).toDateString();
    const isEditing = editingId === msg.id;

    return (
      <div key={msg.id}>
        {showDate && (
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[10px] text-muted-foreground font-medium px-2">
              {new Date(msg.created_at).toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric' })}
            </span>
            <div className="flex-1 h-px bg-border" />
          </div>
        )}
        <div className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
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
          <div className="max-w-[75%] group relative">
            {showAvatar && !isOwn && (
              <p className="text-[11px] font-bold text-primary mb-0.5 px-1">{msg.user_name}</p>
            )}

            {isEditing ? (
              <div className="flex items-center gap-1.5 bg-muted/80 rounded-2xl p-1.5">
                <Input
                  ref={editInputRef}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="flex-1 h-8 text-sm bg-background"
                  style={{ borderRadius: '12px' }}
                  maxLength={1000}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSaveEdit(); if (e.key === 'Escape') handleCancelEdit(); }}
                />
                <Button size="icon" variant="ghost" aria-label={t('save')} onClick={handleSaveEdit} className="h-7 w-7 text-emerald-500">
                  <Check size={14} />
                </Button>
                <Button size="icon" variant="ghost" aria-label={t('cancel')} onClick={handleCancelEdit} className="h-7 w-7 text-muted-foreground">
                  <X size={14} />
                </Button>
              </div>
            ) : (
              <div
                className={`px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                  isOwn
                    ? 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-t-2xl rounded-bl-2xl rounded-br-md'
                    : 'bg-muted/70 text-foreground rounded-t-2xl rounded-br-2xl rounded-bl-md'
                }`}
              >
                {msg.media_url && msg.media_type === 'image' && (
                  <a href={msg.media_url} target="_blank" rel="noopener noreferrer">
                    <img src={msg.media_url} alt={t('attachedImage')} className="max-w-full rounded-xl mb-1.5 hover:opacity-90 transition-opacity" style={{ maxHeight: 200 }} loading="lazy" />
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
                {msg.message && <p className="whitespace-pre-wrap break-words">{msg.message}</p>}
                <div className={`flex items-center gap-1.5 mt-1 ${isOwn ? 'opacity-60' : 'text-muted-foreground'}`}>
                  <span className="text-[10px]">
                    {new Date(msg.created_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {msg.edited_at && <span className="text-[9px] italic">{copy.edited}</span>}
                  {msg.is_pinned && <Pin size={10} className="text-amber-500" />}
                </div>
              </div>
            )}

            {/* Action buttons on hover */}
            {!isEditing && (
              <div className={`absolute -top-2 ${isOwn ? '-left-1' : '-right-1'} opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center gap-0.5 bg-card border border-border rounded-xl shadow-md p-0.5`}>
                {/* Edit - only own text messages */}
                {isOwn && msg.message && (
                  <button aria-label={copy.edit} onClick={() => handleStartEdit(msg)} className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                    <Pencil size={11} />
                  </button>
                )}
                {/* Pin - admin only */}
                {isAdmin && (
                  <button aria-label={copy.pin} aria-pressed={msg.is_pinned} onClick={() => togglePin(msg.id, msg.is_pinned)} className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-amber-500">
                    {msg.is_pinned ? <PinOff size={11} /> : <Pin size={11} />}
                  </button>
                )}
                {/* Delete */}
                {(isOwn || isAdmin) && (
                  <button aria-label={copy.remove} onClick={() => deleteMessage(msg.id)} className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-destructive">
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <OnboardingGate>
      <div className="flex flex-col flex-1 min-h-0">
        {/* Pinned messages bar */}
        {pinnedMessages.length > 0 && (
          <div className="shrink-0 border-b border-amber-500/20 bg-amber-500/5">
            <button
              onClick={() => setShowPinned(!showPinned)}
              className="w-full flex items-center gap-2 px-4 py-2 text-xs font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors"
            >
              <Pin size={13} />
              <span>{copy.pinned} ({pinnedMessages.length})</span>
              <span className="mr-auto text-[10px] font-normal text-muted-foreground">
                {showPinned ? copy.hide + ' ▲' : copy.show + ' ▼'}
              </span>
            </button>
            {showPinned && (
              <div className="px-4 pb-3 space-y-2 max-h-40 overflow-y-auto">
                {pinnedMessages.map((msg) => (
                  <div key={msg.id} className="flex items-start gap-2 p-2 rounded-xl bg-card border border-amber-500/20">
                    <Avatar className="w-6 h-6 shrink-0">
                      {msg.avatar_url && <AvatarImage src={msg.avatar_url} />}
                      <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{msg.user_name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-foreground">{msg.user_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{msg.message || copy.media}</p>
                    </div>
                    {isAdmin && (
                      <button aria-label={copy.unpin} onClick={() => togglePin(msg.id, true)} className="shrink-0 text-muted-foreground hover:text-destructive">
                        <PinOff size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Messages */}
        <div className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto min-h-0 px-4 py-3 space-y-3">
          {loading && messages.length === 0 && (
            <div className="flex justify-center py-16">
              <Loader2 size={28} className="animate-spin text-primary" />
            </div>
          )}
          {messages.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <div className="text-4xl">💬</div>
              <p className="text-foreground font-bold">{copy.welcome}</p>
              <p className="text-sm text-muted-foreground">{copy.first}</p>
            </div>
          )}
          {messages.map((msg, i) => renderMessage(msg, i, messages))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="shrink-0 border-t border-border bg-card/95 backdrop-blur-xl px-4 py-3 mb-16" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="max-w-2xl mx-auto flex items-center gap-2"
          >
            <input type="file" accept="image/*,video/*,image/gif" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
            <Button type="button" aria-label={t('attachedImage')} variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} disabled={uploading}
              className="shrink-0 h-10 w-10 text-muted-foreground hover:text-primary hover:bg-primary/10" style={{ borderRadius: '12px' }}>
              {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            </Button>
            <VoiceRecorder onRecorded={handleVoiceRecorded} disabled={uploading} />
            <Input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} aria-label={t('typeMessage')} placeholder={t('typeMessage')}
              className="flex-1 border-border/50 bg-background/60 focus:bg-background h-10 text-sm px-4"
              style={{ borderRadius: '20px' }} autoComplete="off" maxLength={1000} />
            <Button type="submit" aria-label={t('sendMessage')} size="icon" disabled={!text.trim() || sending || uploading}
              className="shrink-0 h-10 w-10 shadow-md shadow-primary/20 disabled:shadow-none" style={{ borderRadius: '14px' }}>
              <Send size={16} />
            </Button>
          </form>
        </div>
      </div>
    </OnboardingGate>
  );
};

export default GlobalChatView;
