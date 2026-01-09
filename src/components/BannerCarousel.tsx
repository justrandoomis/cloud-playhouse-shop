import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBanners } from '@/hooks/useBanners';
import { useStore } from '@/context/StoreContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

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
        className="w-full h-48 md:h-64 lg:h-80 bg-muted animate-pulse mb-8"
        style={{ borderRadius: '25px' }}
      />
    );
  }

  if (activeBanners.length === 0) {
    return null;
  }

  return (
    <div 
      className="relative w-full h-40 sm:h-48 md:h-64 lg:h-80 mb-8 overflow-hidden group mx-auto"
      style={{ borderRadius: '20px', maxWidth: '100%' }}
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
    >
      {/* Slides */}
      <div 
        className="flex h-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(${currentIndex * 100}%)` }}
      >
        {activeBanners.map((banner, index) => (
          <div 
            key={banner.id}
            className={`min-w-full h-full relative shrink-0 ${banner.linkUrl ? 'cursor-pointer' : ''}`}
            style={{ transform: `translateX(-${index * 100}%)` }}
            onClick={() => handleBannerClick(banner)}
          >
            <img 
              src={banner.imageUrl}
              alt={banner.title}
              className="w-full h-full object-cover"
            />
            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            
            {/* Content */}
            <div className="absolute bottom-0 right-0 left-0 p-6 text-white text-right">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">{banner.title}</h2>
              {banner.subtitle && (
                <p className="text-sm md:text-base opacity-90">{banner.subtitle}</p>
              )}
              {banner.linkUrl && (
                <div 
                  className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                  style={{ borderRadius: '15px' }}
                >
                  {banner.linkUrl.startsWith('coupon:') ? (
                    <>
                      <Copy size={16} />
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
