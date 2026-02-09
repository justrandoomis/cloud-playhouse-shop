import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBanners } from '@/hooks/useBanners';
import { useStore } from '@/context/StoreContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getOptimizedImageUrl, generateSrcSet, BANNER_IMAGE_SIZES } from '@/lib/imageOptimization';

const BannerCarousel = () => {
  const { banners, loading } = useBanners();
  const { products, setSelectedProduct } = useStore();
  const { toast } = useToast();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const activeBanners = banners.filter(b => b.isActive);

  const handleBannerClick = (banner: typeof activeBanners[0]) => {
    if (!banner.linkUrl) return;

    if (banner.linkUrl.startsWith('product:')) {
      const productId = banner.linkUrl.replace('product:', '');
      const product = products.find(p => p.id === productId);
      if (product) {
        setSelectedProduct(product);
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
    // Resume auto-play after 5 seconds
    setTimeout(() => setIsAutoPlaying(true), 5000);
  };

  // Auto-play
  useEffect(() => {
    if (!isAutoPlaying || activeBanners.length <= 1) return;

    const interval = setInterval(nextSlide, 4000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, nextSlide, activeBanners.length]);

  if (loading) {
    return (
      <div 
        className="w-full mb-8 bg-muted animate-pulse"
        style={{ 
          borderRadius: '20px',
          aspectRatio: '16/6',
        }}
      />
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
      {/* Fixed aspect ratio container 16:6 */}
      <div className="relative w-full" style={{ aspectRatio: '16/6' }}>
        {/* Slides */}
        <div 
          className="absolute inset-0 flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(${currentIndex * 100}%)` }}
        >
          {activeBanners.map((banner, index) => (
            <div 
              key={banner.id}
              className={`absolute inset-0 shrink-0 ${banner.linkUrl ? 'cursor-pointer' : ''}`}
              style={{ transform: `translateX(-${index * 100}%)` }}
              onClick={() => handleBannerClick(banner)}
            >
              <img 
                src={getOptimizedImageUrl(banner.imageUrl, index === 0 ? BANNER_IMAGE_SIZES.desktop : BANNER_IMAGE_SIZES.mobile)}
                srcSet={generateSrcSet(banner.imageUrl, [400, 600, 800])}
                sizes="(max-width: 768px) 400px, (max-width: 1024px) 600px, 800px"
                alt={banner.title}
                width={800}
                height={300}
                loading={index === 0 ? "eager" : "lazy"}
                decoding={index === 0 ? "sync" : "async"}
                fetchPriority={index === 0 ? "high" : "auto"}
                className="w-full h-full object-cover"
                style={{ objectPosition: 'center' }}
                onError={(e) => {
                  // Fallback to original URL if optimization fails
                  const target = e.target as HTMLImageElement;
                  if (target.src !== banner.imageUrl) {
                    target.src = banner.imageUrl;
                    target.srcset = '';
                  }
                }}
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

      {/* Navigation Arrows */}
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

      {/* Dots */}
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
