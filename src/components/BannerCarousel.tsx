import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useBanners } from '@/hooks/useBanners';
import { useStore } from '@/context/StoreContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getOptimizedImageUrl, BANNER_IMAGE_SIZES } from '@/lib/imageOptimization';

// Banner image with blur effect
const BannerImage = ({ 
  src, 
  srcSet,
  sizes,
  alt, 
  isActive,
  priority = false 
}: { 
  src: string; 
  srcSet?: string;
  sizes?: string;
  alt: string; 
  isActive: boolean;
  priority?: boolean;
}) => {
  const [isLoaded, setIsLoaded] = useState(false);

  // Reset loaded state when src changes
  useEffect(() => {
    setIsLoaded(false);
  }, [src]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-secondary/30">
      {/* Shimmer placeholder */}
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-500',
          isLoaded ? 'opacity-0' : 'opacity-100'
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
        <div 
          className="absolute inset-0 opacity-40"
          style={{
            background: `
              radial-gradient(ellipse at 30% 50%, hsl(var(--primary) / 0.3) 0%, transparent 60%),
              radial-gradient(ellipse at 70% 50%, hsl(var(--accent) / 0.2) 0%, transparent 60%)
            `,
            filter: 'blur(30px)',
          }}
        />
      </div>

      {/* Actual image */}
      {isActive && (
        <img 
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          width={800}
          height={300}
          loading={priority ? "eager" : "lazy"}
          decoding={priority ? "sync" : "async"}
          fetchPriority={priority ? "high" : "auto"}
          onLoad={() => setIsLoaded(true)}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            // Try original URL without optimization
            if (!target.src.includes('object/public')) {
              target.src = target.src.replace('/render/image/', '/object/');
            }
            setIsLoaded(true);
          }}
          className={cn(
            'w-full h-full object-cover transition-all duration-700',
            isLoaded 
              ? 'opacity-100 blur-0 scale-100' 
              : 'opacity-0 blur-md scale-105'
          )}
          style={{ objectPosition: 'center' }}
        />
      )}
    </div>
  );
};

const BannerCarousel = () => {
  const { banners, loading } = useBanners();
  const { products } = useStore();
  const { toast } = useToast();
  const [, setSearchParams] = useSearchParams();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const activeBanners = banners.filter(b => b.isActive);

  const handleBannerClick = (banner: typeof activeBanners[0], e: React.MouseEvent) => {
    e.stopPropagation();
    if (!banner.linkUrl) return;

    if (banner.linkUrl.startsWith('product:')) {
      const productId = banner.linkUrl.replace('product:', '');
      const product = products.find(p => p.id === productId);
      if (product) {
        setSearchParams({ product: product.id });
      }
    } else if (banner.linkUrl.startsWith('coupon:')) {
      const couponCode = banner.linkUrl.replace('coupon:', '');
      navigator.clipboard.writeText(couponCode);
      toast({
        title: 'تم نسخ الكوبون!',
        description: `الكود: ${couponCode}`,
      });
    }
  };

  const nextSlide = useCallback(() => {
    if (activeBanners.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
  }, [activeBanners.length]);

  const prevSlide = useCallback(() => {
    if (activeBanners.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  }, [activeBanners.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 5000);
  };

  useEffect(() => {
    if (!isAutoPlaying || activeBanners.length <= 1) return;

    const interval = setInterval(nextSlide, 4000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, nextSlide, activeBanners.length]);

  if (loading) {
    return (
      <div 
        className="w-full mb-8 bg-muted overflow-hidden"
        style={{ 
          borderRadius: '20px',
          aspectRatio: '16/6',
        }}
      >
        <div className="w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
      </div>
    );
  }

  if (activeBanners.length === 0) {
    return null;
  }

  return (
    <div 
      className="relative w-full mb-8 overflow-hidden group mx-auto"
      style={{ borderRadius: '20px' }}
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
    >
      <div className="relative w-full" style={{ aspectRatio: '16/6' }}>
        <div 
          className="absolute inset-0 flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(${currentIndex * 100}%)` }}
        >
          {activeBanners.map((banner, index) => (
            <div 
              key={banner.id}
              className={`absolute inset-0 shrink-0 ${banner.linkUrl ? 'cursor-pointer' : ''}`}
              style={{ transform: `translateX(-${index * 100}%)` }}
              onClick={(e) => handleBannerClick(banner, e)}
            >
              <BannerImage 
                src={getOptimizedImageUrl(banner.imageUrl, BANNER_IMAGE_SIZES.mobile)}
                srcSet={`${getOptimizedImageUrl(banner.imageUrl, BANNER_IMAGE_SIZES.mobile)} 400w, ${getOptimizedImageUrl(banner.imageUrl, BANNER_IMAGE_SIZES.tablet)} 600w, ${getOptimizedImageUrl(banner.imageUrl, BANNER_IMAGE_SIZES.desktop)} 800w`}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 800px"
                alt={banner.title}
                isActive={Math.abs(index - currentIndex) <= 1}
                priority={index === 0}
              />
              
              
              {/* Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              
              {/* Content */}
              <div className="absolute bottom-0 right-0 left-0 p-3 sm:p-6 text-white text-right">
                <h2 className="text-base sm:text-xl md:text-2xl font-bold mb-1 line-clamp-1">{banner.title}</h2>
                {banner.subtitle && (
                  <p className="text-xs sm:text-sm opacity-90 line-clamp-1">{banner.subtitle}</p>
                )}
                {banner.linkUrl && (
                  <div 
                    className="inline-flex items-center gap-1 sm:gap-2 mt-2 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
                    style={{ borderRadius: '15px' }}
                  >
                    {banner.linkUrl.startsWith('coupon:') ? (
                      <>
                        <Copy size={12} />
                        نسخ الكوبون
                      </>
                    ) : banner.linkUrl.startsWith('product:') ? (
                      'عرض المنتج'
                    ) : (
                      'اكتشف المزيد'
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {activeBanners.length > 1 && (
        <>
          <Button
            variant="secondary"
            size="icon"
            className="absolute left-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ borderRadius: '50%' }}
            onClick={prevSlide}
          >
            <ChevronLeft size={24} />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ borderRadius: '50%' }}
            onClick={nextSlide}
          >
            <ChevronRight size={24} />
          </Button>
        </>
      )}

      {activeBanners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {activeBanners.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={cn(
                "w-2 h-2 rounded-full transition-all",
                index === currentIndex 
                  ? "w-6 bg-white" 
                  : "bg-white/50 hover:bg-white/70"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BannerCarousel;
