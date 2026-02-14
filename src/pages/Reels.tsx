import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Volume2, VolumeX, X, Play, ShoppingCart, ChevronDown, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProducts } from '@/hooks/useProducts';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Product } from '@/types';

interface ReelComment {
  id: string;
  product_id: string;
  user_id: string | null;
  user_name: string;
  content: string;
  parent_id: string | null;
  likes_count: number;
  created_at: string;
  replies?: ReelComment[];
}

const isDirectVideoUrl = (url: string): boolean => {
  if (!url) return false;
  const videoExts = ['.mp4', '.webm', '.ogg', '.mov'];
  const lower = url.toLowerCase();
  return videoExts.some(ext => lower.includes(ext)) || lower.includes('/videos/');
};

const isFacebookUrl = (url: string): boolean => {
  if (!url) return false;
  return url.includes('facebook.com') || url.includes('fb.watch');
};

const getFacebookCleanUrl = (url: string): string => {
  return url.split('?')[0];
};

const extractEmbedUrl = (url: string): string => {
  if (!url) return '';
  if (isDirectVideoUrl(url)) return url;
  if (isFacebookUrl(url)) {
    // Facebook embeds handled via SDK, return empty
    return '';
  }
  if (url.includes('instagram.com')) {
    const match = url.match(/\/(reel|p)\/([^/?]+)/);
    if (match) return `https://www.instagram.com/${match[1]}/${match[2]}/embed/`;
  }
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    const match = url.match(/(?:v=|youtu\.be\/)([^&?]+)/);
    if (match) return `https://www.youtube.com/embed/${match[1]}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&loop=1`;
  }
  if (url.includes('tiktok.com')) {
    const match = url.match(/video\/(\d+)/);
    if (match) return `https://www.tiktok.com/embed/v2/${match[1]}`;
  }
  return url;
};

// Mute indicator overlay that auto-hides
const MuteIndicator = ({ isMuted, show }: { isMuted: boolean; show: boolean }) => {
  if (!show) return null;
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none animate-fade-in">
      <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
        {isMuted ? <VolumeX size={28} className="text-white" /> : <Volume2 size={28} className="text-white" />}
      </div>
    </div>
  );
};

const ReelCard = ({
  product,
  isActive,
  isMuted,
  onToggleMute,
  onViewDetails,
  shouldPreload,
  onDirectMute,
}: {
  product: Product;
  isActive: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onViewDetails: (product: Product) => void;
  shouldPreload: boolean;
  onDirectMute: (muted: boolean) => void;
}) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [isPaused, setIsPaused] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<ReelComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [commentsRefreshKey, setCommentsRefreshKey] = useState(0);
  const [showMuteIndicator, setShowMuteIndicator] = useState(false);

  const videoUrl = (product as any).videoUrl || '';
  const isDirect = isDirectVideoUrl(videoUrl);
  const isFB = isFacebookUrl(videoUrl);
  const fbCleanUrl = useMemo(() => isFB ? getFacebookCleanUrl(videoUrl) : '', [videoUrl, isFB]);
  const embedUrl = useMemo(() => extractEmbedUrl(videoUrl), [videoUrl]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fbContainerRef = useRef<HTMLDivElement>(null);
  const fbInitializedRef = useRef(false);
  
  // Gesture refs
  const lastTapRef = useRef(0);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressRef = useRef(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserId(user.id);
    });
  }, []);

  // Initialize video muted state on mount
  useEffect(() => {
    if (!isDirect || !videoRef.current) return;
    videoRef.current.muted = true; // Always start muted (browser policy)
  }, [isDirect]);

  // Load Facebook SDK and render FB video
  useEffect(() => {
    if (!isFB || !isActive || !fbContainerRef.current) return;
    
    // Load FB SDK if not already loaded
    const loadFBSDK = () => {
      if ((window as any).FB) {
        renderFBVideo();
        return;
      }
      if (document.getElementById('facebook-jssdk')) {
        // SDK script exists but not loaded yet, wait
        const checkInterval = setInterval(() => {
          if ((window as any).FB) {
            clearInterval(checkInterval);
            renderFBVideo();
          }
        }, 200);
        setTimeout(() => clearInterval(checkInterval), 10000);
        return;
      }
      const script = document.createElement('script');
      script.id = 'facebook-jssdk';
      script.src = 'https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v22.0';
      script.async = true;
      script.defer = true;
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        const checkInterval = setInterval(() => {
          if ((window as any).FB) {
            clearInterval(checkInterval);
            renderFBVideo();
          }
        }, 200);
        setTimeout(() => clearInterval(checkInterval), 10000);
      };
      document.body.appendChild(script);
    };

    const renderFBVideo = () => {
      if (!fbContainerRef.current || fbInitializedRef.current) return;
      fbInitializedRef.current = true;
      fbContainerRef.current.innerHTML = `<div class="fb-video" data-href="${fbCleanUrl}" data-width="auto" data-allowfullscreen="true" data-autoplay="true" data-show-text="false"></div>`;
      (window as any).FB.XFBML.parse(fbContainerRef.current);
    };

    loadFBSDK();

    return () => {
      fbInitializedRef.current = false;
    };
  }, [isFB, isActive, fbCleanUrl]);
  // Handle active/inactive transitions
  useEffect(() => {
    if (!isDirect || !videoRef.current) return;
    if (!isActive) {
      videoRef.current.pause();
      videoRef.current.muted = true; // Force mute inactive videos
    } else {
      // When becoming active, sync muted state and play
      videoRef.current.muted = isMuted;
      if (!isPaused) {
        videoRef.current.play().catch(() => {});
      }
    }
  }, [isActive]);

  // Handle pause/play toggle - only for active video
  useEffect(() => {
    if (!isDirect || !videoRef.current || !isActive) return;
    if (isPaused) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {});
    }
  }, [isPaused]);

  // Direct mute toggle - called from click handlers (satisfies browser autoplay policy)
  const toggleMuteDirect = useCallback(() => {
    if (isDirect && videoRef.current) {
      const newMuted = !videoRef.current.muted;
      videoRef.current.muted = newMuted;
      onDirectMute(newMuted);
    } else {
      onToggleMute();
    }
    setShowMuteIndicator(true);
    setTimeout(() => setShowMuteIndicator(false), 800);
  }, [isDirect, onDirectMute, onToggleMute]);

  // Fetch likes
  useEffect(() => {
    const fetchLikes = async () => {
      const { count } = await supabase
        .from('reels_likes' as any)
        .select('*', { count: 'exact', head: true })
        .eq('product_id', product.id);
      setLikesCount(count || 0);

      if (userId) {
        const { data } = await supabase
          .from('reels_likes' as any)
          .select('id')
          .eq('product_id', product.id)
          .eq('user_id', userId)
          .maybeSingle();
        setIsLiked(!!data);
      }
    };
    fetchLikes();
  }, [product.id, userId]);

  // Fetch comments
  const fetchComments = useCallback(async () => {
    const { data } = await supabase
      .from('reels_comments' as any)
      .select('*')
      .eq('product_id', product.id)
      .order('created_at', { ascending: true });

    if (data) {
      const topLevel = (data as any[]).filter((c: any) => !c.parent_id);
      const withReplies = topLevel.map((c: any) => ({
        ...c,
        replies: (data as any[]).filter((r: any) => r.parent_id === c.id),
      }));
      setComments(withReplies);
    }
  }, [product.id]);

  useEffect(() => {
    if (showComments) fetchComments();
  }, [showComments, commentsRefreshKey, fetchComments]);

  const handleToggleLike = async () => {
    if (!userId) {
      toast({ title: 'يجب تسجيل الدخول', variant: 'destructive' });
      return;
    }
    if (isLiked) {
      await supabase.from('reels_likes' as any).delete().eq('product_id', product.id).eq('user_id', userId);
      setIsLiked(false);
      setLikesCount(prev => prev - 1);
    } else {
      await supabase.from('reels_likes' as any).insert({ product_id: product.id, user_id: userId } as any);
      setIsLiked(true);
      setLikesCount(prev => prev + 1);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!userId) return;
    const { data: existing } = await supabase
      .from('reels_likes' as any)
      .select('id')
      .eq('comment_id', commentId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      await supabase.from('reels_likes' as any).delete().eq('id', (existing as any).id);
    } else {
      await supabase.from('reels_likes' as any).insert({ comment_id: commentId, user_id: userId } as any);
    }
    setCommentsRefreshKey(k => k + 1);
  };

  const handleAddComment = async (parentId?: string) => {
    if (!userId) {
      toast({ title: 'يجب تسجيل الدخول', variant: 'destructive' });
      return;
    }
    const text = parentId ? replyText : newComment;
    if (!text.trim()) return;

    const { data: profile } = await supabase.from('profiles').select('full_name').eq('user_id', userId).maybeSingle();

    const { error } = await supabase.from('reels_comments' as any).insert({
      product_id: product.id,
      user_id: userId,
      user_name: profile?.full_name || 'مستخدم',
      content: text.trim(),
      parent_id: parentId || null,
    } as any);

    if (error) {
      toast({ title: 'حدث خطأ', description: error.message, variant: 'destructive' });
      return;
    }

    if (parentId) {
      setReplyText('');
      setReplyingTo(null);
    } else {
      setNewComment('');
    }
    setCommentsRefreshKey(k => k + 1);
  };

  const handleEditComment = async (commentId: string) => {
    if (!editText.trim()) return;
    await supabase.from('reels_comments' as any).update({ content: editText.trim() } as any).eq('id', commentId);
    setEditingComment(null);
    setEditText('');
    setCommentsRefreshKey(k => k + 1);
  };

  const handleDeleteComment = async (commentId: string) => {
    await supabase.from('reels_comments' as any).delete().eq('id', commentId);
    setCommentsRefreshKey(k => k + 1);
  };

  // Gesture: single tap = mute toggle, double tap = play/pause, long press = pause
  const handleTouchStart = useCallback(() => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setIsPaused(true);
    }, 500);
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (isLongPressRef.current) {
      isLongPressRef.current = false;
      setIsPaused(false);
      return;
    }
  }, []);

  const handleVideoClick = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (isLongPressRef.current) return;

    const now = Date.now();
    const timeSinceLastTap = now - lastTapRef.current;
    lastTapRef.current = now;

    if (timeSinceLastTap < 300) {
      // Double tap = play/pause toggle
      setIsPaused(prev => !prev);
    } else {
      // Single tap = mute/unmute (direct call satisfies browser policy)
      setTimeout(() => {
        if (Date.now() - lastTapRef.current >= 280) {
          toggleMuteDirect();
        }
      }, 300);
    }
  }, [toggleMuteDirect]);

  const renderComment = (comment: ReelComment, isReply = false) => (
    <div key={comment.id} className={isReply ? "flex gap-2" : "space-y-2"}>
      <div className={isReply ? "flex gap-2 w-full" : "flex gap-3"}>
        <div className={`${isReply ? 'w-6 h-6' : 'w-8 h-8'} rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0`}>
          <span className={`${isReply ? 'text-[10px]' : 'text-xs'} font-bold text-primary`}>{comment.user_name.charAt(0)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`${isReply ? 'text-xs' : 'text-sm'} font-bold text-foreground`}>{comment.user_name}</span>
            <span className="text-xs text-muted-foreground">
              {new Date(comment.created_at).toLocaleDateString('ar-IQ')}
            </span>
          </div>

          {editingComment === comment.id ? (
            <div className="flex gap-2 mt-1">
              <Input
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="flex-1 h-8 text-sm"
                style={{ borderRadius: '15px' }}
                onKeyDown={(e) => e.key === 'Enter' && handleEditComment(comment.id)}
              />
              <Button size="sm" onClick={() => handleEditComment(comment.id)} className="h-8 rounded-full px-3 text-xs">حفظ</Button>
              <Button size="sm" variant="ghost" onClick={() => setEditingComment(null)} className="h-8 rounded-full px-2 text-xs">إلغاء</Button>
            </div>
          ) : (
            <p className={`${isReply ? 'text-xs' : 'text-sm'} text-foreground mt-1`}>{comment.content}</p>
          )}

          <div className="flex items-center gap-3 mt-2">
            <button onClick={() => handleLikeComment(comment.id)} className="text-xs text-muted-foreground hover:text-primary">
              ❤️ إعجاب
            </button>
            {!isReply && (
              <button onClick={() => setReplyingTo(comment.id)} className="text-xs text-muted-foreground hover:text-primary">
                رد
              </button>
            )}
            {userId === comment.user_id && (
              <>
                <button onClick={() => { setEditingComment(comment.id); setEditText(comment.content); }} className="text-xs text-muted-foreground hover:text-primary flex items-center gap-0.5">
                  <Pencil size={10} /> تعديل
                </button>
                <button onClick={() => handleDeleteComment(comment.id)} className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-0.5">
                  <Trash2 size={10} /> حذف
                </button>
              </>
            )}
          </div>

          {!isReply && comment.replies && comment.replies.length > 0 && (
            <div className="mt-3 mr-4 space-y-2 border-r-2 border-border pr-3">
              {comment.replies.map((reply) => renderComment(reply, true))}
            </div>
          )}

          {!isReply && replyingTo === comment.id && (
            <div className="flex gap-2 mt-2">
              <Input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="اكتب رداً..."
                className="flex-1 h-8 text-sm"
                style={{ borderRadius: '15px' }}
                onKeyDown={(e) => e.key === 'Enter' && handleAddComment(comment.id)}
              />
              <Button size="sm" onClick={() => handleAddComment(comment.id)} className="h-8 rounded-full px-3 text-xs">
                رد
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative w-full h-full bg-black snap-start snap-always flex items-center justify-center">
      <div className="relative h-full w-full max-w-[calc(100dvh*9/16)] mx-auto">
        {/* Video area */}
        <div
          className="absolute inset-0 bg-black flex items-center justify-center overflow-hidden"
          onClick={handleVideoClick}
          onMouseDown={handleTouchStart}
          onMouseUp={handleTouchEnd}
          onMouseLeave={handleTouchEnd}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {isDirect ? (
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full h-full object-contain"
              loop
              playsInline
              muted
              preload={shouldPreload ? 'metadata' : 'none'}
            />
          ) : isFB ? (
            <div className="w-full h-full overflow-hidden relative flex items-center justify-center">
              <div
                ref={fbContainerRef}
                className="w-full h-full flex items-center justify-center"
                style={{ minHeight: '100%' }}
              />
              {!isActive && (
                <div className="absolute inset-0 bg-black flex items-center justify-center">
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover opacity-30" />
                </div>
              )}
            </div>
          ) : embedUrl ? (
            <div className="w-full h-full overflow-hidden relative">
              <iframe
                src={isActive ? embedUrl : ''}
                className="absolute border-0"
                style={{
                  top: '-80px',
                  left: '-20px',
                  width: 'calc(100% + 40px)',
                  height: 'calc(100% + 160px)',
                  pointerEvents: 'none',
                  visibility: (isActive && !isPaused) ? 'visible' : 'hidden',
                }}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
              {(!isActive || isPaused) && (
                <div className="absolute inset-0 bg-black flex items-center justify-center">
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover opacity-30" />
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 text-muted-foreground">
              <img src={product.image} alt={product.name} className="w-48 h-48 object-cover rounded-2xl" />
              <p className="text-sm">لا يوجد فيديو</p>
            </div>
          )}

          {/* Pause overlay */}
          {isPaused && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none">
              <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                <Play size={32} className="text-white/90 ml-1" />
              </div>
            </div>
          )}

          {/* Mute indicator */}
          <MuteIndicator isMuted={isMuted} show={showMuteIndicator} />
        </div>

        {/* Right side compact actions */}
        <div className="absolute right-2 bottom-36 flex flex-col items-center gap-3 z-20">
          {/* Like */}
          <button onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); handleToggleLike(); }} className="flex flex-col items-center gap-0.5">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${isLiked ? 'bg-destructive/20' : 'bg-black/30 backdrop-blur-sm'}`}>
              <Heart size={18} className={`transition-transform duration-150 active:scale-125 ${isLiked ? 'text-destructive fill-destructive' : 'text-white/90'}`} />
            </div>
            <span className="text-white/80 text-[10px] font-medium">{likesCount || ''}</span>
          </button>

          {/* Comments */}
          <button onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setShowComments(true); }} className="flex flex-col items-center gap-0.5">
            <div className="w-9 h-9 rounded-full flex items-center justify-center bg-black/30 backdrop-blur-sm transition-all duration-200">
              <MessageCircle size={18} className="text-white/90 active:scale-125 transition-transform duration-150" />
            </div>
            <span className="text-white/80 text-[10px] font-medium">{comments.length || ''}</span>
          </button>

          {/* Bookmark */}
          <button onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); toggleFavorite(product.id); }} className="flex flex-col items-center gap-0.5">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${isFavorite(product.id) ? 'bg-primary/20' : 'bg-black/30 backdrop-blur-sm'}`}>
              <Bookmark size={18} className={`transition-transform duration-150 active:scale-125 ${isFavorite(product.id) ? 'text-primary fill-primary' : 'text-white/90'}`} />
            </div>
          </button>

          {/* Mute button */}
          <button onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); toggleMuteDirect(); }} className="flex flex-col items-center gap-0.5">
            <div className="w-9 h-9 rounded-full flex items-center justify-center bg-black/30 backdrop-blur-sm transition-all duration-200">
              {isMuted ? <VolumeX size={18} className="text-white/90" /> : <Volume2 size={18} className="text-white/90" />}
            </div>
          </button>
        </div>

        {/* Bottom product card */}
        <div className="absolute bottom-0 left-0 right-0 z-20 px-3 pb-3">
          <div className="bg-card/85 backdrop-blur-md rounded-2xl p-3 border border-border/30">
            <div className="flex items-center gap-3">
              <img
                src={product.image}
                alt={product.name}
                className="w-11 h-11 rounded-xl object-cover border border-border/50 flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <h3 className="text-foreground font-bold text-sm truncate">{product.name}</h3>
                <p className="text-primary text-sm font-bold">{product.price.toLocaleString()} {t('currency')}</p>
              </div>
              <Button
                size="sm"
                onClick={(e) => { e.stopPropagation(); onViewDetails(product); }}
                className="gap-1 flex-shrink-0 rounded-full text-xs h-8 px-3"
              >
                <ShoppingCart size={14} />
                التفاصيل
              </Button>
            </div>
          </div>
        </div>

        {/* Comments Sheet */}
        {showComments && (
          <div className="absolute inset-0 z-30 flex flex-col" onClick={(e) => { if (e.target === e.currentTarget) setShowComments(false); }}>
            <div className="flex-1" onClick={() => setShowComments(false)} />
            <div className="bg-card rounded-t-3xl max-h-[60vh] flex flex-col animate-slide-up" dir="rtl">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h3 className="font-bold text-foreground">التعليقات</h3>
                <Button variant="ghost" size="icon" onClick={() => setShowComments(false)} className="rounded-full">
                  <X size={20} />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {comments.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm py-8">لا توجد تعليقات بعد</p>
                )}
                {comments.map((comment) => renderComment(comment))}
              </div>
              <div className="p-4 border-t border-border">
                <div className="flex gap-2">
                  <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="أضف تعليقاً..."
                    className="flex-1"
                    style={{ borderRadius: '20px' }}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                  />
                  <Button onClick={() => handleAddComment()} className="rounded-full px-4" disabled={!newComment.trim()}>
                    نشر
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const Reels = () => {
  const navigate = useNavigate();
  const { products, loading } = useProducts();
  const [isMuted, setIsMuted] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const reelProducts = products.filter((p: any) => p.videoUrl);

  const handleViewDetails = (product: Product) => {
    navigate(`/?product=${product.id}`);
  };

  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    const scrollTop = containerRef.current.scrollTop;
    const height = containerRef.current.clientHeight;
    const index = Math.round(scrollTop / height);
    setActiveIndex(index);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/60 to-transparent">
        <h2 className="text-white font-bold text-lg">ريلز</h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/')}
          className="text-white hover:bg-white/20 rounded-full"
        >
          <X size={24} />
        </Button>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center text-white/60 gap-4">
          <Loader2 size={48} className="animate-spin" />
          <p>جاري التحميل...</p>
        </div>
      ) : reelProducts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-white/60 gap-4">
          <Play size={64} />
          <p>لا توجد ريلز حالياً</p>
          <Button variant="outline" onClick={() => navigate('/')} className="rounded-full">
            العودة للرئيسية
          </Button>
        </div>
      ) : (
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-scroll snap-y snap-mandatory"
          style={{ scrollSnapType: 'y mandatory' }}
        >
          {reelProducts.map((product, index) => (
            <div key={product.id} className="w-full snap-start" style={{ height: '100dvh' }}>
              <ReelCard
                product={product}
                isActive={index === activeIndex}
                isMuted={isMuted}
                onToggleMute={() => setIsMuted(prev => !prev)}
                onDirectMute={(muted) => setIsMuted(muted)}
                onViewDetails={handleViewDetails}
                shouldPreload={Math.abs(index - activeIndex) <= 2}
              />
            </div>
          ))}
        </div>
      )}

      {reelProducts.length > 1 && activeIndex === 0 && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 animate-bounce">
          <ChevronDown size={28} className="text-white/60" />
        </div>
      )}
    </div>
  );
};

export default Reels;
