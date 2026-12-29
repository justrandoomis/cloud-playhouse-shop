import { lazy, Suspense, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Volume2, VolumeX, X, Play, ShoppingCart, ChevronDown, ChevronUp, Loader2, Pencil, Trash2, Star, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useStore } from '@/context/StoreContext';
import { useAuth } from '@/hooks/useAuth';
import { communityCopy } from './communityCopy';
import './reels.css';
import { useFavorites } from '@/hooks/useFavorites';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Product } from '@/types';
import { useReviewMedia, type ReviewMedia } from '@/hooks/useReviews';
import { useSharedPromotions } from '@/context/PromotionsContext';
import { catalogPrice, productName } from '@/lib/catalog';

const ProductSheet = lazy(() => import('@/components/ProductSheet'));

function ReelPrice({ product }: { product: Product }) {
  const { getProductPromotion } = useSharedPromotions();
  const { t } = useLanguage();
  const discount = getProductPromotion(product.id, product.category)?.discountPercentage;
  return <>{catalogPrice(product, discount).toLocaleString()} {t('currency')}</>;
}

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

function mediaSource(value: string): { video?: string; embed?: string } {
  try {
    const url = new URL(value, location.origin);
    if (url.protocol !== 'https:' && url.origin !== location.origin) return {};
    const host = (name: string) => url.hostname === name || url.hostname.endsWith('.' + name);
    if (host('youtube.com') || host('youtube-nocookie.com') || host('youtu.be')) {
      const id = host('youtu.be') ? url.pathname.split('/')[1]
        : url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
      if (!id || !/^[\w-]{11}$/.test(id)) return {};
      return { embed: 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&playsinline=1&loop=1&playlist=' + id };
    }
    if (host('facebook.com') || host('fb.watch')) {
      return { embed: 'https://www.facebook.com/plugins/video.php?show_text=false&autoplay=true&mute=1&href=' + encodeURIComponent(url.href) };
    }
    if (/\.(mp4|webm|ogg|mov|m4v)$/i.test(url.pathname) || url.pathname.includes('/videos/')) return { video: url.href };
    if (host('instagram.com')) {
      const post = url.pathname.match(/^\/(reel|p)\/([\w-]+)/);
      if (post) return { embed: 'https://www.instagram.com/' + post[1] + '/' + post[2] + '/embed/' };
    }
    if (host('tiktok.com')) {
      const clip = url.pathname.match(/video\/(\d+)/);
      if (clip) return { embed: 'https://www.tiktok.com/embed/v2/' + clip[1] };
    }
    return url.origin !== location.origin ? { embed: url.href } : {};
  } catch {
    return {};
  }
}

const reelLabels = {
  ar: { like: 'إعجاب', comments: 'التعليقات', sound: 'الصوت', unavailable: 'تعذّر تشغيل الفيديو', details: 'التفاصيل', experiences: 'تجارب المستخدمين' },
  ku: { like: 'بەدڵمە', comments: 'لێدوانەکان', sound: 'دەنگ', unavailable: 'ڤیدیۆکە پەخش ناکرێت', details: 'وردەکارییەکان', experiences: 'ئەزموونی بەکارهێنەران' },
  en: { like: 'Like', comments: 'Comments', sound: 'Sound', unavailable: 'Unable to play this video', details: 'Details', experiences: 'Customer experiences' },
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
  const { t, language } = useLanguage();
  const copy = communityCopy[language];
  const labels = reelLabels[language];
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
  const userId = useAuth().user?.id;
  const [commentsRefreshKey, setCommentsRefreshKey] = useState(0);
  const [failed, setFailed] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const { video, embed } = useMemo(() => mediaSource(product.videoUrl ?? ''), [product.videoUrl]);
  const player = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLInputElement>(null);
  const displayName = productName(product, language);
  const paused = isPaused || showComments;

  useEffect(() => {
    if (!isActive) {
      setShowComments(false);
      return;
    }
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape' && showComments) {
        event.stopImmediatePropagation();
        setShowComments(false);
        return;
      }
      if (event.target instanceof HTMLElement && event.target.closest('input, button, textarea, [contenteditable]')) return;
      if (showComments || failed || !video) return;
      if (event.code === 'Space') {
        event.preventDefault();
        setIsPaused(previous => !previous);
      }
      if (event.code === 'KeyM') onToggleMute();
    }
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [isActive, onToggleMute, showComments, failed, video]);

  function updateProgress() {
    const el = player.current;
    const slider = progress.current;
    if (!slider || !el || !Number.isFinite(el.duration)) return;
    slider.max = String(el.duration);
    slider.value = String(el.currentTime);
  }

  useEffect(() => {
    const el = player.current;
    if (!video || !el || failed) return;
    el.muted = isMuted || !isActive;
    if (!isActive || paused) {
      el.pause();
      return;
    }
    let disposed = false;
    el.play().catch(error => {
      if (disposed || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        if (!isMuted) onDirectMute(true);
        else setIsPaused(true);
      } else setFailed(true);
    });
    return () => { disposed = true; el.pause(); };
  }, [video, isActive, isMuted, paused, failed, onDirectMute]);

  // === Fetch likes ===
  useEffect(() => {
    if (!isActive) return;
    const fetchLikes = async () => {
      const { count } = await supabase
        .from('reels_likes')
        .select('*', { count: 'exact', head: true })
        .eq('product_id', product.id);
      setLikesCount(count || 0);

      if (userId) {
        const { data } = await supabase
          .from('reels_likes')
          .select('id')
          .eq('product_id', product.id)
          .eq('user_id', userId)
          .maybeSingle();
        setIsLiked(!!data);
      }
    };
    fetchLikes();
  }, [product.id, userId, isActive]);

  // === Fetch comments ===
  const fetchComments = useCallback(async () => {
    const { data } = await supabase
      .from('reels_comments')
      .select('*')
      .eq('product_id', product.id)
      .order('created_at', { ascending: true });

    if (data) {
      const topLevel = data.filter((c) => !c.parent_id);
      const withReplies = topLevel.map((c) => ({
        ...c,
        replies: data.filter((r) => r.parent_id === c.id),
      }));
      setComments(withReplies);
    }
  }, [product.id]);

  useEffect(() => {
    if (showComments) fetchComments();
  }, [showComments, commentsRefreshKey, fetchComments]);

  const handleToggleLike = async () => {
    if (!userId) {
      toast({ title: t('loginRequired'), variant: 'destructive' });
      return;
    }
    if (isLiked) {
      await supabase.from('reels_likes').delete().eq('product_id', product.id).eq('user_id', userId);
      setIsLiked(false);
      setLikesCount(prev => prev - 1);
    } else {
      await supabase.from('reels_likes').insert({ product_id: product.id, user_id: userId });
      setIsLiked(true);
      setLikesCount(prev => prev + 1);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!userId) return;
    const { data: existing } = await supabase
      .from('reels_likes')
      .select('id')
      .eq('comment_id', commentId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      await supabase.from('reels_likes').delete().eq('id', (existing).id);
    } else {
      await supabase.from('reels_likes').insert({ comment_id: commentId, user_id: userId });
    }
    setCommentsRefreshKey(k => k + 1);
  };

  const handleAddComment = async (parentId?: string) => {
    if (!userId) {
      toast({ title: t('loginRequired'), variant: 'destructive' });
      return;
    }
    const text = parentId ? replyText : newComment;
    if (!text.trim()) return;

    const { data: profile } = await supabase.from('profiles').select('full_name').eq('user_id', userId).maybeSingle();

    const { error } = await supabase.from('reels_comments').insert({
      product_id: product.id,
      user_id: userId,
      user_name: profile?.full_name || copy.guest,
      content: text.trim(),
      parent_id: parentId || null,
    });

    if (error) {
      toast({ title: copy.failed, variant: 'destructive' });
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
    await supabase.from('reels_comments').update({ content: editText.trim() }).eq('id', commentId);
    setEditingComment(null);
    setEditText('');
    setCommentsRefreshKey(k => k + 1);
  };

  const handleDeleteComment = async (commentId: string) => {
    await supabase.from('reels_comments').delete().eq('id', commentId);
    setCommentsRefreshKey(k => k + 1);
  };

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
              <Button size="sm" onClick={() => handleEditComment(comment.id)} className="h-8 rounded-full px-3 text-xs">{t('save')}</Button>
              <Button size="sm" variant="ghost" onClick={() => setEditingComment(null)} className="h-8 rounded-full px-2 text-xs">{t('cancel')}</Button>
            </div>
          ) : (
            <p className={`${isReply ? 'text-xs' : 'text-sm'} text-foreground mt-1`}>{comment.content}</p>
          )}

          <div className="flex items-center gap-3 mt-2">
            <button onClick={() => handleLikeComment(comment.id)} className="text-xs text-muted-foreground hover:text-primary">
              {labels.like}
            </button>
            {!isReply && (
              <button onClick={() => setReplyingTo(comment.id)} className="text-xs text-muted-foreground hover:text-primary">
                {copy.reply}
              </button>
            )}
            {userId && userId === comment.user_id && (
              <>
                <button onClick={() => { setEditingComment(comment.id); setEditText(comment.content); }} className="text-xs text-muted-foreground hover:text-primary flex items-center gap-0.5">
                  <Pencil size={10} /> {copy.edit}
                </button>
                <button onClick={() => handleDeleteComment(comment.id)} className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-0.5">
                  <Trash2 size={10} /> {copy.remove}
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
                placeholder={copy.reply} aria-label={copy.reply}
                className="flex-1 h-8 text-sm"
                style={{ borderRadius: '15px' }}
                onKeyDown={(e) => e.key === 'Enter' && handleAddComment(comment.id)}
              />
              <Button size="sm" onClick={() => handleAddComment(comment.id)} className="h-8 rounded-full px-3 text-xs">
                {copy.reply}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="reel-frame relative mx-auto overflow-hidden bg-black">
      <div className="absolute inset-0 flex items-center justify-center text-white">
        {failed || (!video && !embed) ? (
          <div className="space-y-4 text-center">
            <p role="status">{labels.unavailable}</p>
            {video && <Button onClick={() => { setBuffering(true); setFailed(false); setIsPaused(false); }}>{t('retry')}</Button>}
          </div>
        ) : video ? (
          <>
            <video ref={player} src={video} poster={product.image} muted={!isActive || isMuted}
              className="size-full object-contain" loop playsInline preload={isActive ? 'auto' : shouldPreload ? 'metadata' : 'none'}
              onLoadedMetadata={updateProgress} onTimeUpdate={updateProgress} onPlaying={() => setBuffering(false)}
              onWaiting={() => setBuffering(true)} onError={() => setFailed(true)} />
            <button type="button" aria-label={isPaused ? copy.play : copy.pause}
              className="absolute inset-0 grid place-items-center touch-pan-y"
              onClick={() => setIsPaused(p => !p)}>
              {isPaused ? <Play size={62} className="rounded-full bg-black/60 p-4" />
                : isActive && buffering && <Loader2 className="size-9 animate-spin" />}
            </button>
          </>
        ) : isActive && !showComments ? (
          <iframe title={displayName} src={embed} className="size-full border-0"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
        ) : <img src={product.image} alt="" className="size-full object-contain" />}
      </div>
      <div className="reel-actions absolute end-3 z-20 flex flex-col items-center gap-3 text-white">
        <button aria-label={labels.like} aria-pressed={isLiked} onClick={handleToggleLike}>
          <div><Heart className={isLiked ? 'fill-rose-400 text-rose-400' : ''} /></div>
          {likesCount > 0 && <span className="text-xs">{likesCount}</span>}
        </button>
        <button aria-label={labels.comments} onClick={() => setShowComments(true)}><div><MessageCircle /></div></button>
        <button aria-label={t('favorite')} aria-pressed={isFavorite(product.id)} onClick={() => toggleFavorite(product.id)}>
          <div><Bookmark className={isFavorite(product.id) ? 'fill-cyan-200 text-cyan-200' : ''} /></div>
        </button>
        {video && !failed && <button aria-label={labels.sound} aria-pressed={!isMuted} onClick={onToggleMute}>
          <div>{isMuted ? <VolumeX /> : <Volume2 />}</div>
        </button>}
      </div>
      <div className="reel-controls absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pt-5">
        {video && !failed && (
          <input ref={progress} aria-label={copy.seek} dir="ltr" type="range" min={0} defaultValue={0} step={0.1}
            className="reel-track block h-8 w-full"
            onChange={event => {
              const el = player.current;
              if (el && Number.isFinite(el.duration)) el.currentTime = event.target.valueAsNumber;
            }} />
        )}
        <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/85 p-2.5 text-white backdrop-blur-lg">
          <img src={product.image} alt="" className="size-12 shrink-0 rounded-xl bg-white object-cover" />
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-sm font-bold">{displayName}</h3>
            <p className="text-sm font-bold text-cyan-200"><ReelPrice product={product} /></p>
          </div>
          <Button onClick={() => onViewDetails(product)}
            className="shrink-0 gap-1.5 rounded-full bg-cyan-200 px-3 text-sm font-extrabold text-slate-900 hover:bg-cyan-100">
            <ShoppingCart size={16} />{labels.details}
          </Button>
        </div>
      </div>

        {/* Comments Sheet */}
        {showComments && (
          <div className="absolute inset-0 z-30 flex flex-col" onClick={(e) => { if (e.target === e.currentTarget) setShowComments(false); }}>
            <div className="flex-1" onClick={() => setShowComments(false)} />
            <div className="bg-card rounded-t-3xl max-h-[60vh] flex flex-col animate-slide-up">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h3 className="font-bold text-foreground">{labels.comments}</h3>
                <Button variant="ghost" size="icon" aria-label={t('close')} onClick={() => setShowComments(false)} className="rounded-full">
                  <X size={20} />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {comments.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm py-8">{copy.noComments}</p>
                )}
                {comments.map((comment) => renderComment(comment))}
              </div>
              <div className="p-4 border-t border-border">
                <div className="flex gap-2">
                  <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    aria-label={copy.comment} placeholder={copy.comment}
                    className="flex-1"
                    style={{ borderRadius: '20px' }}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                  />
                  <Button onClick={() => handleAddComment()} className="rounded-full px-4" disabled={!newComment.trim()}>
                    {copy.post}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

// User Experience Card for review media - Full screen vertical layout
const UserExperienceCard = ({ review, products, onViewDetails }: { review: ReviewMedia; products: Product[]; onViewDetails: (p: Product) => void }) => {
  const product = products.find(p => p.id === review.product_id);
  const { t, language } = useLanguage();
  const [imageIndex, setImageIndex] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) element.pause();
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [review.video_url]);

  return (
    <div className="flex h-[82dvh] w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-black">
      <div className="relative min-h-0 flex-1">
      {/* Full-screen media */}
      {review.video_url ? (
        <video
          ref={video}
          src={review.video_url}
          poster={product?.image}
          controls
          playsInline
          preload="none"
          className="absolute inset-0 w-full h-full object-contain bg-black"
        />
      ) : review.images?.[0] ? (
        <img
          src={review.images[imageIndex]}
          alt={reelLabels[language].experiences} loading="lazy"
          className="absolute inset-0 w-full h-full object-contain bg-black"
        />
      ) : null}

      </div>
      <div className="space-y-2 bg-slate-900 p-3">
        {/* Rating */}
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(s => (
            <Star key={s} size={14} className={s <= review.rating ? 'text-warning fill-warning' : 'text-white/30'} />
          ))}
        </div>

        {/* Content */}
        <p className="text-white text-sm line-clamp-3">{review.content}</p>

        {/* Product Card */}
        {product && (
          <button type="button"
            className="flex w-full items-center gap-2 bg-black/50 text-start backdrop-blur-sm rounded-xl p-2.5"
            onClick={() => { video.current?.pause(); onViewDetails(product); }}
          >
            <img src={product.image} alt="" className="w-10 h-10 rounded-lg object-cover" />
            <span className="flex-1 min-w-0">
              <span className="block text-xs font-bold text-white truncate">{productName(product, language)}</span>
              <span className="text-xs text-cyan-200 font-bold"><ReelPrice product={product} /></span>
            </span>
            <ShoppingCart size={16} className="text-white/70" />
          </button>
        )}

        {/* Multiple images thumbnails */}
        {!review.video_url && review.images?.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {review.images.map((img: string, i: number) => (
              <button key={img} type="button" onClick={() => setImageIndex(i)} aria-label={t('attachedImage') + ' ' + (i + 1)} aria-pressed={i === imageIndex}>
                <img src={img} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0 border-2 border-white/30" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const Reels = () => {
  const navigate = useNavigate();
  const { products, productsLoading: loading, productsError, refetchProducts } = useStore();
  const location = useLocation();
  const selected = products.find(product => product.id === location.state?.reelProductId);
  const [isMuted, setIsMuted] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'reels' | 'experiences'>('reels');
  const { data: mediaReviews = [], isPending: reviewsLoading, isError, refetch } = useReviewMedia(activeTab === 'experiences');
  const containerRef = useRef<HTMLDivElement>(null);

  const reelProducts = products.filter(p => p.videoUrl?.trim());

  const handleViewDetails = (product: Product) => {
    navigate(location.pathname + location.search, { state: { reelProductId: product.id } });
  };

  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    const scrollTop = containerRef.current.scrollTop;
    const height = containerRef.current.clientHeight;
    const index = Math.round(scrollTop / height);
    setActiveIndex(index);
  }, []);

  const { t, language } = useLanguage();
  const copy = communityCopy[language];
  const [visible, setVisible] = useState(!document.hidden);
  const step = useCallback((offset: number) => {
    const el = containerRef.current;
    if (el) el.scrollTo({
      top: (activeIndex + offset) * el.clientHeight,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [activeIndex]);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    const keyboard = (e: KeyboardEvent) => {
      if (selected || e.defaultPrevented) return;
      if (e.key === 'Escape') navigate('/');
      if (activeTab !== 'reels' || (e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable]'))) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        step(e.key === 'ArrowDown' ? 1 : -1);
      }
    };
    document.addEventListener('visibilitychange', update);
    window.addEventListener('keydown', keyboard);
    return () => {
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('keydown', keyboard);
    };
  }, [step, navigate, activeTab, selected]);

  return (
    <main className="reels-stage fixed inset-0 z-50 flex flex-col">
      <div className="reel-nav absolute z-30 flex items-center">
        <div className="flex w-fit max-w-max items-center rounded-full border border-white/15 bg-black/60 p-1 backdrop-blur-md">
          <button aria-pressed={activeTab === 'reels'} onClick={() => setActiveTab('reels')}>{t('reels')}</button>
          <button aria-pressed={activeTab === 'experiences'} onClick={() => { setActiveTab('experiences'); setActiveIndex(0); }}>
            {reelLabels[language].experiences}
          </button>
        </div>
        <button className="reel-step ms-auto shrink-0" aria-label={t('close')} onClick={() => navigate('/')}><X /></button>
      </div>

      {activeTab === 'experiences' ? (
        /* User Experiences - Vertical scroll like reels */
        <div className="flex-1 overflow-y-scroll snap-y snap-mandatory scroll-pt-16 pt-16">
          {reviewsLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 size={32} className="animate-spin text-white/50" />
            </div>
          ) : isError ? (
            <div className="grid justify-items-center gap-4 py-20 text-white">
              <p role="alert">{t('loadFailed')}</p>
              <Button onClick={() => refetch()}>{t('retry')}</Button>
            </div>
          ) : mediaReviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-200 gap-3">
              <Star size={48} />
              <p className="text-sm">{copy.noReviews}</p>
            </div>
          ) : (
            <div className="mx-auto max-w-lg space-y-3 px-2 pb-4">
              {mediaReviews.map((review) => (
                <div key={review.id} className="snap-start">
                  <UserExperienceCard
                    review={review}
                    products={products}
                    onViewDetails={handleViewDetails}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Reels Content */
        <>
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center text-white/60 gap-4">
              <Loader2 size={48} className="animate-spin" />
              <p>{t('loading')}</p>
            </div>
          ) : reelProducts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-white/60 gap-4">
              <Play size={64} />
              <p>{productsError ? t('loadFailed') : copy.empty}</p>
              {productsError && <Button onClick={refetchProducts}>{t('retry')}</Button>}
              <Button onClick={() => navigate('/')} className="rounded-full">
                {t('backToHome')}
              </Button>
            </div>
          ) : (
            <div
              ref={containerRef}
              onScroll={handleScroll}
              className="reel-feed flex-1 overflow-y-scroll snap-y snap-mandatory"
              style={{ scrollSnapType: 'y mandatory' }}
            >
              {reelProducts.map((product, index) => (
                <div key={product.id} className="h-full w-full snap-start snap-always">
                  {Math.abs(index - activeIndex) <= 1 && <ReelCard
                    product={product}
                    isActive={visible && !selected && index === activeIndex}
                    isMuted={isMuted}
                    onToggleMute={() => setIsMuted(prev => !prev)}
                    onDirectMute={setIsMuted}
                    onViewDetails={handleViewDetails}
                    shouldPreload={index === activeIndex + 1}
                  />}
                </div>
              ))}
            </div>
          )}

          {reelProducts.length > 1 && (
            <div className="reel-switch absolute top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 text-white md:flex">
              <button className="reel-step" aria-label={t('previous')} disabled={activeIndex === 0} onClick={() => step(-1)}><ChevronUp /></button>
              <span dir="ltr" className="text-xs font-bold">{activeIndex + 1} / {reelProducts.length}</span>
              <button className="reel-step" aria-label={t('next')} disabled={activeIndex >= reelProducts.length - 1} onClick={() => step(1)}><ChevronDown /></button>
            </div>
          )}
        </>
      )}
      {selected && <Suspense fallback={null}>
        <ProductSheet key={selected.id} product={selected} isOpen onClose={() => navigate(-1)} />
      </Suspense>}
    </main>
  );
};

export default Reels;
